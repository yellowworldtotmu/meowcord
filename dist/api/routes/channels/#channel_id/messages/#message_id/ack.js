"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const router = (0, express_1.Router)({ mergeParams: true });
// TODO: public read receipts & privacy scoping
// TODO: send read state event to all channel members
// TODO: advance-only notification cursor
router.post("/", (0, middlewares_1.route)({
    requestBody: "MessageAcknowledgeSchema",
    responses: {
        200: {},
        403: {},
    },
}), async (req, res) => {
    const { channel_id, message_id } = req.params;
    const permission = await (0, util_1.getPermission)(req.user_id, undefined, channel_id, { user: req.user?.id === req.user_id ? req.user : undefined });
    permission.hasThrow("VIEW_CHANNEL");
    database_1.GuildInsights.visit(channel_id, req.user_id);
    const body = req.body;
    const changes = {
        last_message_id: message_id,
        mention_count: body.manual ? Math.max(0, body.mention_count ?? 0) : 0,
        ...(body.flags !== undefined && { flags: body.flags }),
    };
    const read_state = await database_1.ReadState.findOne({
        where: { user_id: req.user_id, channel_id },
    });
    if (read_state)
        await database_1.ReadState.update({ id: read_state.id }, changes);
    else
        await database_1.ReadState.create({ user_id: req.user_id, channel_id, ...changes }).save();
    await (0, util_1.emitEvent)({
        event: "MESSAGE_ACK",
        user_id: req.user_id,
        data: {
            channel_id,
            message_id,
            version: Date.now(),
            ...(body.manual && { manual: true, mention_count: changes.mention_count }),
        },
    });
    res.json({ token: null });
});
exports.default = router;
//# sourceMappingURL=ack.js.map