"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const util_2 = require("@spacebar/api/util");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({
    right: "OPERATOR",
    spacebarOnly: true,
    description: "List incidents and maintenance windows, newest first",
    query: {
        limit: { type: "number", required: false },
        offset: { type: "number", required: false },
    },
}), async (req, res) => {
    const limit = Math.min(Math.max(Number(req.query.limit) || 50, 1), 100);
    const offset = Math.max(Number(req.query.offset) || 0, 0);
    const [incidents, total] = await database_1.StatusIncident.findAndCount({
        order: { created_at: "DESC" },
        take: limit,
        skip: offset,
    });
    const components = await database_1.StatusComponent.find();
    res.json({ total, incidents: incidents.map((i) => (0, util_2.serializeIncident)(i, components)) });
});
router.post("/", (0, middlewares_1.route)({
    right: "OPERATOR",
    spacebarOnly: true,
    requestBody: "AdminStatusIncidentCreateSchema",
    description: "Open an incident, or schedule maintenance (impact: maintenance)",
}), async (req, res) => {
    const body = req.body;
    const components = await database_1.StatusComponent.find();
    const componentIds = (body.component_ids ?? []).filter((id) => components.some((c) => c.id === id));
    const now = new Date();
    const incident = await database_1.StatusIncident.create({
        name: body.name.trim(),
        impact: body.impact,
        status: body.status,
        component_ids: componentIds,
        scheduled_for: body.scheduled_for ? new Date(body.scheduled_for) : null,
        scheduled_until: body.scheduled_until ? new Date(body.scheduled_until) : null,
        updates: [
            {
                id: util_1.Snowflake.generate(),
                status: body.status,
                body: body.body.trim(),
                created_at: now.toISOString(),
            },
        ],
        created_at: now,
        updated_at: now,
        resolved_at: database_1.RESOLVED_INCIDENT_STATES.includes(body.status) ? now : null,
    }).save();
    // scheduled maintenance leaves components alone until it actually starts
    const componentStatus = body.component_status ?? (body.impact === "maintenance" ? (body.status === "in_progress" ? "under_maintenance" : undefined) : undefined);
    if (componentStatus && !database_1.RESOLVED_INCIDENT_STATES.includes(body.status))
        await (0, util_2.setComponentsStatus)(componentIds, componentStatus);
    res.status(201).json((0, util_2.serializeIncident)(incident, await database_1.StatusComponent.find()));
});
exports.default = router;
//# sourceMappingURL=index.js.map