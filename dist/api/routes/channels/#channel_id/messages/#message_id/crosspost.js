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
    permission: "VIEW_CHANNEL",
    responses: {
        200: {
            body: "PublicMessage",
        },
    },
}), async (req, res) => {
    const { channel_id, message_id } = req.params;
    const channel = await database_1.Channel.findOneOrFail({ where: { id: channel_id } });
    if (channel.type !== schemas_1.ChannelType.GUILD_NEWS)
        throw util_2.DiscordApiErrors.CANNOT_EXECUTE_ON_THIS_CHANNEL_TYPE;
    const message = await database_1.Message.findOneOrFail({
        where: { id: message_id, channel_id },
        relations: {
            author: true,
            attachments: true,
            sticker_items: true,
            mentions: true,
            mention_roles: true,
        },
    });
    req.permission.hasThrow(message.author_id === req.user_id ? "SEND_MESSAGES" : "MANAGE_MESSAGES");
    if (message.flags & Number(util_2.MessageFlags.FLAGS.CROSSPOSTED))
        throw util_2.DiscordApiErrors.ALREADY_CROSSPOSTED;
    if (message.type !== schemas_1.MessageType.DEFAULT && message.type !== schemas_1.MessageType.REPLY)
        throw util_2.DiscordApiErrors.CANNOT_EXECUTE_ON_SYSTEM_MESSAGE;
    message.flags |= Number(util_2.MessageFlags.FLAGS.CROSSPOSTED);
    await database_1.Message.update({ id: message.id }, { flags: message.flags });
    await (0, util_2.emitEvent)({
        event: "MESSAGE_UPDATE",
        channel_id,
        data: message.toJSON(),
    });
    const followers = await database_1.Webhook.find({
        where: { type: schemas_1.WebhookType.ChannelFollower, source_channel_id: channel_id },
    });
    for (const webhook of followers) {
        try {
            const copy = await (0, util_1.handleMessage)({
                id: util_2.Snowflake.generate(),
                content: message.content,
                embeds: message.embeds ?? [],
                sticker_ids: message.sticker_items?.map((s) => s.id),
                type: schemas_1.MessageType.DEFAULT,
                flags: Number(util_2.MessageFlags.FLAGS.IS_CROSSPOST),
                pinned: false,
                webhook_id: webhook.id,
                username: webhook.name,
                channel_id: webhook.channel_id,
                message_reference: { message_id: message.id, channel_id, guild_id: channel.guild_id },
                allowed_mentions: { parse: [] },
                attachments: [],
                timestamp: new Date(),
            });
            await copy.save();
            await (0, util_2.emitEvent)({
                event: "MESSAGE_CREATE",
                channel_id: webhook.channel_id,
                data: copy.toJSON(),
            });
            (0, util_1.postHandleMessage)(copy).catch((e) => console.error("[Crosspost] post-message handler failed", e));
        }
        catch (e) {
            console.error(`[Crosspost] failed to deliver ${message.id} to webhook ${webhook.id}`, e);
        }
    }
    return res.json(message.toJSON());
});
exports.default = router;
//# sourceMappingURL=crosspost.js.map