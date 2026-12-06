"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const util_1 = require("@spacebar/api/util");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({}), async (req, res) => {
    const { request_id } = req.params;
    const request = await (0, util_1.findJoinRequest)({ id: request_id });
    if (!request)
        throw util_1.UNKNOWN_JOIN_REQUEST;
    if (request.user_id === req.user_id)
        return res.json(request.toJSON("self"));
    await (0, util_1.requireJoinRequestModerator)(request.guild_id, req.user_id).catch(() => {
        throw util_1.UNKNOWN_JOIN_REQUEST;
    });
    res.json(request.toJSON("moderator"));
});
router.post("/interview", (0, middlewares_1.route)({}), async (req, res) => {
    const { request_id } = req.params;
    const request = await (0, util_1.findJoinRequest)({ id: request_id });
    if (!request)
        throw util_1.UNKNOWN_JOIN_REQUEST;
    await (0, util_1.requireJoinRequestModerator)(request.guild_id, req.user_id);
    res.json(await (0, util_1.openInterview)(request, req.user_id));
});
exports.default = router;
//# sourceMappingURL=index.js.map