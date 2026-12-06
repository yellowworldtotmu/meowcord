"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const util_2 = require("@spacebar/api/util");
const router = (0, express_1.Router)({ mergeParams: true });
router.post("/", (0, middlewares_1.route)({ permission: "VIEW_CHANNEL" }), async (req, res) => {
    const { poll_id, channel_id } = req.params;
    const message = await database_1.Message.findOne({ where: { id: poll_id, channel_id } });
    if (!message)
        throw util_1.DiscordApiErrors.UNKNOWN_MESSAGE;
    if (!message.poll)
        throw util_1.DiscordApiErrors.NON_POLL_MESSAGE_CANNOT_EXPIRE;
    if (message.poll.results?.is_finalized || new Date() > new Date(message.poll.expiry))
        throw util_1.DiscordApiErrors.POLL_EXPIRED;
    if (message.author_id !== req.user_id)
        req.permission?.hasThrow("MANAGE_MESSAGES");
    const finalized = await (0, util_2.finalizePoll)(message.id);
    res.json(finalized?.toPublicJSON(req.user_id));
});
exports.default = router;
//# sourceMappingURL=expire.js.map