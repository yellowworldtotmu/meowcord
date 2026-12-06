"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/api/util");
const router = (0, express_1.Router)({ mergeParams: true });
router.patch("/", (0, middlewares_1.route)({
    right: "OPERATOR",
    spacebarOnly: true,
    requestBody: "AdminStatusIncidentUpdateSchema",
    description: "Edit an incident's title, impact, components or maintenance window (post an update to change its status)",
}), async (req, res) => {
    const body = req.body;
    const incident = await database_1.StatusIncident.findOneOrFail({
        where: { id: req.params.incident_id },
    });
    const components = await database_1.StatusComponent.find();
    if (body.name !== undefined)
        incident.name = body.name.trim();
    if (body.impact !== undefined)
        incident.impact = body.impact;
    if (body.component_ids !== undefined)
        incident.component_ids = body.component_ids.filter((id) => components.some((c) => c.id === id));
    if (body.scheduled_for !== undefined)
        incident.scheduled_for = body.scheduled_for ? new Date(body.scheduled_for) : null;
    if (body.scheduled_until !== undefined)
        incident.scheduled_until = body.scheduled_until ? new Date(body.scheduled_until) : null;
    incident.updated_at = new Date();
    await incident.save();
    res.json((0, util_1.serializeIncident)(incident, components));
});
router.delete("/", (0, middlewares_1.route)({
    right: "OPERATOR",
    spacebarOnly: true,
    description: "Delete an incident entirely",
    responses: { 204: {} },
}), async (req, res) => {
    const incident = await database_1.StatusIncident.findOneOrFail({
        where: { id: req.params.incident_id },
    });
    await database_1.StatusIncident.delete({ id: incident.id });
    await (0, util_1.releaseComponents)(incident);
    res.sendStatus(204);
});
exports.default = router;
//# sourceMappingURL=index.js.map