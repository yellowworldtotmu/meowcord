"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const util_1 = require("@spacebar/api/util");
const index_1 = require("../index");
const index_2 = require("./index");
const router = (0, express_1.Router)({ mergeParams: true });
router.post("/", (0, middlewares_1.route)({
    right: "MODERATE_USERS",
    spacebarOnly: true,
    description: "Mark an incident as over. New activity of the same kind in the same server starts a new incident.",
}), async (req, res) => {
    const incident = await (0, index_2.findIncident)(req.params.incident_id);
    if (!incident.ended_at)
        await (0, util_1.endIncident)(incident, req.user_id);
    const [serialized] = await (0, index_1.serializeIncidents)([incident]);
    res.json(serialized);
});
exports.default = router;
//# sourceMappingURL=end.js.map