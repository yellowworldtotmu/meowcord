"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const util_1 = require("@spacebar/util");
const util_2 = require("@spacebar/api/util");
const router = (0, express_1.Router)({ mergeParams: true });
router.patch("/", (0, middlewares_1.route)({ permission: "KICK_MEMBERS", requestBody: "GuildJoinRequestActionSchema" }), async (req, res) => {
    const { guild_id, request_id } = req.params;
    const { action, rejection_reason } = req.body;
    const request = (await (0, util_2.findJoinRequest)({ guild_id, id: request_id })) ?? (await (0, util_2.findJoinRequest)({ guild_id, user_id: request_id }));
    if (!request)
        throw util_2.UNKNOWN_JOIN_REQUEST;
    res.json((await (0, util_2.actionJoinRequest)(request, req.user_id, action, rejection_reason)).toJSON("moderator"));
});
router.post("/ack", (0, middlewares_1.route)({}), async (req, res) => {
    const { guild_id, request_id } = req.params;
    if (request_id !== req.user_id) {
        const request = await (0, util_2.findJoinRequest)({ guild_id, id: request_id });
        if (!request)
            throw util_2.UNKNOWN_JOIN_REQUEST;
        if (request.user_id !== req.user_id)
            throw util_1.DiscordApiErrors.MISSING_PERMISSIONS;
    }
    await (0, util_2.ackJoinRequest)(guild_id, req.user_id);
    res.sendStatus(204);
});
exports.default = router;
//# sourceMappingURL=#request_id.js.map