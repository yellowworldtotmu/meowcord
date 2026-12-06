"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.incidentLive = exports.INCIDENT_IDLE_MS = void 0;
exports.recordIncident = recordIncident;
exports.endIncident = endIncident;
exports.endOpenIncidents = endOpenIncidents;
const typeorm_1 = require("typeorm");
const database_1 = require("@spacebar/database");
exports.INCIDENT_IDLE_MS = 10 * 60 * 1000;
const MAX_INCIDENT_USERS = 2000;
const openIncidents = new Map();
const queues = new Map();
const keyOf = (guild_id, kind) => `${guild_id ?? "instance"}:${kind}`;
const incidentLive = (incident, now = Date.now()) => !incident.ended_at && now - new Date(incident.last_event_at).getTime() < exports.INCIDENT_IDLE_MS;
exports.incidentLive = incidentLive;
function recordIncident(opts) {
    const key = keyOf(opts.guild_id, opts.kind);
    const run = (queues.get(key) ?? Promise.resolve())
        .catch(() => undefined)
        .then(async () => {
        const now = new Date();
        let incident = openIncidents.get(key);
        if (!incident || !(0, exports.incidentLive)(incident, now.getTime()))
            incident =
                (await database_1.RaidIncident.findOne({
                    where: {
                        guild_id: opts.guild_id ?? (0, typeorm_1.IsNull)(),
                        kind: opts.kind,
                        ended_at: (0, typeorm_1.IsNull)(),
                        last_event_at: (0, typeorm_1.MoreThan)(new Date(now.getTime() - exports.INCIDENT_IDLE_MS)),
                    },
                    order: { last_event_at: "DESC" },
                })) ??
                    database_1.RaidIncident.create({
                        guild_id: opts.guild_id ?? null,
                        kind: opts.kind,
                        started_at: now,
                        last_event_at: now,
                        user_ids: [],
                        details: {},
                        actions: [],
                    });
        incident.user_ids = [...new Set([...(incident.user_ids ?? []), ...opts.user_ids])].slice(0, MAX_INCIDENT_USERS);
        incident.event_count = (incident.event_count ?? 0) + 1;
        incident.deleted_messages = (incident.deleted_messages ?? 0) + (opts.deleted_messages ?? 0);
        incident.invite_code ??= opts.invite_code ?? null;
        incident.details = { ...(incident.details ?? {}), ...(opts.details ?? {}) };
        incident.last_event_at = now;
        await incident.save();
        openIncidents.set(key, incident);
        return incident;
    });
    queues.set(key, run);
    run.finally(() => {
        if (queues.get(key) === run)
            queues.delete(key);
    }).catch(() => undefined);
    return run;
}
async function endIncident(incident, by) {
    incident.ended_at = new Date();
    incident.ended_by = by;
    await database_1.RaidIncident.update({ id: incident.id }, { ended_at: incident.ended_at, ended_by: by });
    const key = keyOf(incident.guild_id, incident.kind);
    if (openIncidents.get(key)?.id === incident.id)
        openIncidents.delete(key);
}
async function endOpenIncidents(guild_id, kind, by) {
    const key = keyOf(guild_id, kind);
    await (queues.get(key) ?? Promise.resolve()).catch(() => undefined);
    openIncidents.delete(key);
    await database_1.RaidIncident.update({ guild_id: guild_id ?? (0, typeorm_1.IsNull)(), kind, ended_at: (0, typeorm_1.IsNull)() }, { ended_at: new Date(), ended_by: by ?? null });
}
//# sourceMappingURL=raidIncidents.js.map