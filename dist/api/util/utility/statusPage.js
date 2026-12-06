"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.serializeComponent = serializeComponent;
exports.serializeIncident = serializeIncident;
exports.getStatusSummary = getStatusSummary;
exports.setComponentsStatus = setComponentsStatus;
exports.releaseComponents = releaseComponents;
const typeorm_1 = require("typeorm");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
// statuspage.io-compatible shapes, so existing status tooling (and the discord client's upcoming.json poll) understand them
const IMPACT_SEVERITY = { none: 0, maintenance: 1, minor: 2, major: 3, critical: 4 };
const INDICATOR_DESCRIPTIONS = {
    none: "All Systems Operational",
    maintenance: "Service Under Maintenance",
    minor: "Minor Service Outage",
    major: "Partial System Outage",
    critical: "Major Service Outage",
};
const COMPONENT_INDICATOR = {
    operational: "none",
    under_maintenance: "maintenance",
    degraded_performance: "minor",
    partial_outage: "major",
    major_outage: "critical",
};
function serializeComponent(component) {
    return {
        id: component.id,
        name: component.name,
        description: component.description ?? null,
        status: component.status,
        position: component.position,
        updated_at: component.updated_at,
    };
}
function serializeIncident(incident, components) {
    return {
        id: incident.id,
        name: incident.name,
        status: incident.status,
        impact: incident.impact,
        created_at: incident.created_at,
        updated_at: incident.updated_at,
        resolved_at: incident.resolved_at ?? null,
        scheduled_for: incident.scheduled_for ?? null,
        scheduled_until: incident.scheduled_until ?? null,
        components: components.filter((c) => incident.component_ids.includes(c.id)).map(serializeComponent),
        incident_updates: [...incident.updates].sort((a, b) => b.created_at.localeCompare(a.created_at)),
    };
}
const DAY = 24 * 60 * 60 * 1000;
const UPTIME_DAYS = 90;
const OUTAGE_WEIGHT = { major: 0.3, critical: 1 };
function componentUptime(component, incidents, now) {
    const today = Math.floor(now / DAY) * DAY;
    const firstDay = today - (UPTIME_DAYS - 1) * DAY;
    const createdAt = Number(BigInt(component.id) >> 22n) + util_1.Snowflake.EPOCH;
    const tracked = Math.max(firstDay, createdAt);
    const days = Array.from({ length: UPTIME_DAYS }, (_, i) => ({
        date: new Date(firstDay + i * DAY).toISOString().slice(0, 10),
        indicator: (firstDay + (i + 1) * DAY <= createdAt ? null : "none"),
    }));
    let downtime = 0;
    for (const incident of incidents) {
        if (incident.is_maintenance || !incident.component_ids.includes(component.id))
            continue;
        const start = Math.max(incident.created_at.getTime(), tracked);
        const end = Math.min(incident.resolved_at?.getTime() ?? now, now);
        if (end <= start)
            continue;
        downtime += (end - start) * (OUTAGE_WEIGHT[incident.impact] ?? 0);
        for (let day = Math.floor(start / DAY) * DAY; day < end; day += DAY) {
            const entry = days[(day - firstDay) / DAY];
            if (entry?.indicator && IMPACT_SEVERITY[incident.impact] > IMPACT_SEVERITY[entry.indicator])
                entry.indicator = incident.impact;
        }
    }
    const current = COMPONENT_INDICATOR[component.status];
    const last = days[days.length - 1];
    if (current !== "maintenance" && IMPACT_SEVERITY[current] > IMPACT_SEVERITY[last.indicator ?? "none"])
        last.indicator = current;
    const span = now - tracked;
    return {
        uptime: span > 0 ? Math.max(0, Math.round((1 - downtime / span) * 10000) / 100) : 100,
        uptime_days: days,
    };
}
async function getStatusSummary() {
    const now = Date.now();
    const components = await database_1.StatusComponent.find({ order: { position: "ASC", id: "ASC" } });
    const open = await database_1.StatusIncident.find({
        where: { status: (0, typeorm_1.Not)((0, typeorm_1.In)(database_1.RESOLVED_INCIDENT_STATES)) },
        order: { created_at: "DESC" },
    });
    const recent = await database_1.StatusIncident.find({
        where: {
            status: (0, typeorm_1.In)(database_1.RESOLVED_INCIDENT_STATES),
            resolved_at: (0, typeorm_1.MoreThan)(new Date(now - 14 * DAY)),
        },
        order: { resolved_at: "DESC" },
        take: 25,
    });
    const quarter = components.length
        ? await database_1.StatusIncident.find({
            where: {
                status: (0, typeorm_1.In)(database_1.RESOLVED_INCIDENT_STATES),
                resolved_at: (0, typeorm_1.MoreThan)(new Date(now - UPTIME_DAYS * DAY)),
            },
        })
        : [];
    const incidents = open.filter((i) => !i.is_maintenance);
    const maintenances = open.filter((i) => i.is_maintenance);
    // upcoming maintenance shouldn't colour the page until it starts
    const activeMaintenances = maintenances.filter((i) => i.status !== "scheduled");
    let indicator = "none";
    const raise = (candidate) => {
        if (IMPACT_SEVERITY[candidate] > IMPACT_SEVERITY[indicator])
            indicator = candidate;
    };
    for (const incident of [...incidents, ...activeMaintenances])
        raise(incident.impact);
    for (const component of components)
        raise(COMPONENT_INDICATOR[component.status]);
    const updatedAt = [...components.map((c) => c.updated_at), ...open.map((i) => i.updated_at), ...recent.map((i) => i.updated_at)].reduce((latest, d) => (!latest || d > latest ? d : latest), null);
    return {
        page: {
            id: util_1.Config.get().general.instanceId,
            name: util_1.Config.get().general.instanceName,
            url: util_1.Config.get().general.frontPage,
            updated_at: updatedAt ?? new Date(0),
        },
        status: { indicator, description: INDICATOR_DESCRIPTIONS[indicator] },
        components: components.map((c) => ({
            ...serializeComponent(c),
            ...componentUptime(c, [...open, ...quarter], now),
        })),
        incidents: incidents.map((i) => serializeIncident(i, components)),
        scheduled_maintenances: maintenances.map((i) => serializeIncident(i, components)),
        history: recent.map((i) => serializeIncident(i, components)),
    };
}
async function setComponentsStatus(ids, status) {
    if (!ids.length)
        return;
    await database_1.StatusComponent.update({ id: (0, typeorm_1.In)(ids) }, { status, updated_at: new Date() });
}
// once an incident closes, put its components back to operational unless another open incident still covers them
async function releaseComponents(incident) {
    if (!incident.component_ids.length)
        return;
    const stillOpen = await database_1.StatusIncident.find({
        where: { status: (0, typeorm_1.Not)((0, typeorm_1.In)(database_1.RESOLVED_INCIDENT_STATES)), id: (0, typeorm_1.Not)(incident.id) },
        select: { id: true, component_ids: true },
    });
    const busy = new Set(stillOpen.flatMap((i) => i.component_ids));
    await setComponentsStatus(incident.component_ids.filter((id) => !busy.has(id)), "operational");
}
//# sourceMappingURL=statusPage.js.map