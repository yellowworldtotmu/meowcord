"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const util_1 = require("@spacebar/api/util");
const router = (0, express_1.Router)({ mergeParams: true });
router.patch("/", (0, middlewares_1.route)({ permission: "KICK_MEMBERS", requestBody: "GuildJoinRequestActionSchema" }), async (req, res) => {
    const { guild_id, request_id } = req.params;
    const { action, rejection_reason } = req.body;
    const request = await (0, util_1.findJoinRequest)({ guild_id, id: request_id });
    if (!request)
        throw util_1.UNKNOWN_JOIN_REQUEST;
    res.json((await (0, util_1.actionJoinRequest)(request, req.user_id, action, rejection_reason)).toJSON("moderator"));
});
exports.default = router;
//# sourceMappingURL=#request_id.js.map