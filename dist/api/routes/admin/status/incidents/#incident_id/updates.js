"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const util_2 = require("@spacebar/api/util");
const router = (0, express_1.Router)({ mergeParams: true });
router.post("/", (0, middlewares_1.route)({
    right: "OPERATOR",
    spacebarOnly: true,
    requestBody: "AdminStatusIncidentPostUpdateSchema",
    description: "Post a timeline update to an incident, which also moves it to the given status",
}), async (req, res) => {
    const body = req.body;
    const incident = await database_1.StatusIncident.findOneOrFail({
        where: { id: req.params.incident_id },
    });
    const wasResolved = database_1.RESOLVED_INCIDENT_STATES.includes(incident.status);
    const now = new Date();
    incident.updates = [
        ...incident.updates,
        {
            id: util_1.Snowflake.generate(),
            status: body.status,
            body: body.body.trim(),
            created_at: now.toISOString(),
        },
    ];
    incident.status = body.status;
    incident.updated_at = now;
    const isResolved = database_1.RESOLVED_INCIDENT_STATES.includes(body.status);
    if (isResolved && !wasResolved)
        incident.resolved_at = now;
    if (!isResolved)
        incident.resolved_at = null;
    await incident.save();
    if (isResolved)
        await (0, util_2.releaseComponents)(incident);
    else if (incident.is_maintenance && body.status === "in_progress")
        await (0, util_2.setComponentsStatus)(incident.component_ids, "under_maintenance");
    res.json((0, util_2.serializeIncident)(incident, await database_1.StatusComponent.find()));
});
exports.default = router;
//# sourceMappingURL=updates.js.map