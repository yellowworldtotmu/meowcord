"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const util_1 = require("@spacebar/api/util");
const database_1 = require("@spacebar/database");
const util_2 = require("@spacebar/util");
const schemas_1 = require("@spacebar/schemas");
const router = (0, express_1.Router)({ mergeParams: true });
router.post("/", (0, middlewares_1.route)({
    requestBody: "GreetRequestSchema",
    permission: "SEND_MESSAGES",
    responses: {
        200: {
            body: "PublicMessage",
        },
        404: {},
        400: {
            body: "APIErrorResponse",
        },
    },
}), async (req, res) => {
    const payload = req.body;
    const { channel_id } = req.params;
    const channel = await database_1.Channel.findOneOrFail({
        where: { id: channel_id },
        relations: { recipients: true },
    });
    if (payload.sticker_ids?.length !== 1)
        return res.status(400).json({
            code: 50035,
            message: "Must include exactly one sticker.",
        });
    const reference = payload.message_reference?.message_id
        ? {
            message_id: payload.message_reference.message_id,
            channel_id,
            guild_id: channel.guild_id ?? undefined,
            type: 0,
        }
        : undefined;
    if (reference) {
        const target = await database_1.Message.findOne({
            where: { id: reference.message_id, channel_id },
            select: { id: true, type: true },
        });
        if (!target)
            throw util_2.DiscordApiErrors.UNKNOWN_MESSAGE;
        if (!channel.isDm() && target.type !== schemas_1.MessageType.GUILD_MEMBER_JOIN)
            throw util_2.DiscordApiErrors.CANNOT_EXECUTE_ON_THIS_CHANNEL_TYPE;
    }
    else if (!channel.isDm())
        throw util_2.DiscordApiErrors.CANNOT_EXECUTE_ON_THIS_CHANNEL_TYPE;
    await (0, util_1.assertCanSendDirectMessage)(channel, req.user_id);
    const message = await (0, util_1.handleMessage)({
        channel_id,
        author_id: req.user_id,
        type: schemas_1.MessageType.DEFAULT,
        sticker_ids: payload.sticker_ids,
        allowed_mentions: payload.allowed_mentions,
        message_reference: reference,
        timestamp: new Date(),
    });
    await (0, util_1.reopenDirectMessage)(channel, req.user_id);
    const readState = (await database_1.ReadState.findOne({ where: { user_id: req.user_id, channel_id } })) ?? database_1.ReadState.create({ user_id: req.user_id, channel_id });
    readState.last_message_id = message.id;
    readState.mention_count = 0;
    await message.save();
    await Promise.all([
        readState.save(),
        (0, util_2.emitEvent)({
            event: "MESSAGE_CREATE",
            channel_id,
            data: message.toJSON(),
        }),
    ]);
    (0, util_1.postHandleMessage)(message).catch((e) => console.error("[Greet] post-message handler failed", e));
    res.json(message.toJSON());
});
exports.default = router;
//# sourceMappingURL=greet.js.map