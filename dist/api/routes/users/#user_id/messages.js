"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({
    responses: {
        200: {
            body: "DmMessagesResponseSchema",
        },
        400: {
            body: "APIErrorResponse",
        },
    },
}), async (req, res) => {
    const user = await database_1.User.findOneOrFail({ where: { id: req.params.user_id } });
    const channel = await user.getDmChannelWith(req.user_id);
    if (!channel)
        return res.status(200).send([]);
    const messages = (await database_1.Message.find({
        where: { channel_id: channel.id },
        relations: { author: true },
        order: { timestamp: "DESC" },
        take: Math.min(Math.max(req.query.limit ? Number(req.query.limit) : 50, 1), util_1.Config.get().limits.message.maxPreloadCount),
    })).filter((x) => x !== null);
    const filteredMessages = messages.map((message) => message.toPartialMessage());
    return res.status(200).send(filteredMessages);
});
// TODO: POST to send a message to the user
exports.default = router;
//# sourceMappingURL=messages.js.map