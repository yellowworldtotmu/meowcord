"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const activities_1 = require("@spacebar/api/activities");
const router = (0, express_1.Router)({ mergeParams: true });
router.post("/", (0, middlewares_1.route)({}), async (req, res) => {
    const { session_id } = (req.body ?? {});
    const { data } = await (0, activities_1.launchActivity)({
        userId: req.user_id,
        applicationId: req.params.application_id,
        channelId: req.params.channel_id,
        sessionId: typeof session_id === "string" ? session_id : undefined,
    });
    res.json(data);
});
exports.default = router;
//# sourceMappingURL=#application_id.js.map