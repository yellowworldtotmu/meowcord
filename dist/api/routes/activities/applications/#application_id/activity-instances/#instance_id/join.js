"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const activities_1 = require("@spacebar/api/activities");
const router = (0, express_1.Router)({ mergeParams: true });
router.post("/", (0, middlewares_1.route)({}), async (req, res) => {
    const instance = await database_1.ActivityInstances.find(req.params.application_id, req.params.instance_id);
    if (!instance)
        throw util_1.DiscordApiErrors.UNKNOWN_APPLICATION;
    const { session_id } = (req.body ?? {});
    const { data } = await (0, activities_1.launchActivity)({
        userId: req.user_id,
        applicationId: instance.application_id,
        channelId: instance.channel_id,
        sessionId: typeof session_id === "string" ? session_id : undefined,
    });
    res.json(data);
});
exports.default = router;
//# sourceMappingURL=join.js.map