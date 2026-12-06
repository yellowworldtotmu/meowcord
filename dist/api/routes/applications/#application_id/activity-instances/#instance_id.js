"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({}), async (req, res) => {
    const applicationId = req.params.application_id;
    if (req.user_id !== applicationId)
        throw util_1.DiscordApiErrors.MISSING_ACCESS;
    const instance = await database_1.ActivityInstances.find(applicationId, req.params.instance_id);
    if (!instance)
        throw new util_1.ApiError("Unknown activity instance", 10070, 404);
    const data = await database_1.ActivityInstances.serialize(instance);
    res.json({
        application_id: data.application_id,
        instance_id: data.composite_instance_id,
        launch_id: data.launch_id,
        location: data.location,
        users: data.participants.map((p) => p.user_id),
    });
});
exports.default = router;
//# sourceMappingURL=#instance_id.js.map