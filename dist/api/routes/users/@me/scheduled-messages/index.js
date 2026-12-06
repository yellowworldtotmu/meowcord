"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const HTTPError_1 = require("lambert-server/HTTPError");
const typeorm_1 = require("typeorm");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const util_2 = require("@spacebar/api/util");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({ responses: { 200: {} } }), async (req, res) => {
    const scheduled = await database_1.ScheduledMessage.find({
        where: { user_id: req.user_id },
        order: { send_at: "ASC" },
    });
    const channels = scheduled.length
        ? await database_1.Channel.find({
            where: { id: (0, typeorm_1.In)([...new Set(scheduled.map((s) => s.channel_id))]) },
            select: { id: true, guild_id: true },
        })
        : [];
    const guilds = new Map(channels.map((c) => [c.id, c.guild_id]));
    const author = await database_1.User.findOneOrFail({ where: { id: req.user_id } });
    res.json(scheduled.map((s) => (0, util_2.scheduledMessageJSON)(s, author, guilds.get(s.channel_id))));
});
router.post("/", (0, middlewares_1.route)({
    responses: { 200: {}, 400: { body: "APIErrorResponse" }, 403: { body: "APIErrorResponse" } },
}), async (req, res) => {
    const body = req.body ?? {};
    const channel = await database_1.Channel.findOne({
        where: { id: String(body.channel_id) },
        relations: { recipients: { user: true } },
    });
    if (!channel)
        throw util_1.DiscordApiErrors.UNKNOWN_CHANNEL;
    const permission = await (0, util_1.getPermission)(req.user_id, channel.guild_id ?? undefined, channel);
    permission.hasThrow("VIEW_CHANNEL");
    permission.hasThrow(channel.isThread() ? "SEND_MESSAGES_IN_THREADS" : "SEND_MESSAGES");
    if (!channel.isWritable())
        throw new HTTPError_1.HTTPError(`Cannot send messages to channel of type ${channel.type}`, 400);
    await (0, util_2.assertCanSendDirectMessage)(channel, req.user_id);
    if ((await database_1.ScheduledMessage.count({
        where: { user_id: req.user_id, state: database_1.ScheduledMessageState.SCHEDULED },
    })) >= util_1.SCHEDULED_MESSAGE_LIMIT)
        throw new HTTPError_1.HTTPError(`Maximum number of scheduled messages reached (${util_1.SCHEDULED_MESSAGE_LIMIT})`, 400);
    const payload = {
        content: body.content ?? "",
        flags: body.flags ?? 0,
        message_reference: body.message_reference ?? undefined,
        allowed_mentions: body.allowed_mentions ?? undefined,
        sticker_ids: body.sticker_ids ?? undefined,
        poll: body.poll ?? undefined,
        attachments: (body.attachments ?? []).filter((a) => a?.uploaded_filename),
    };
    (0, util_2.validateScheduledContent)(payload);
    const scheduled = await database_1.ScheduledMessage.create({
        user_id: req.user_id,
        channel_id: channel.id,
        send_at: (0, util_2.validateScheduledSendAt)(body.scheduled_timestamp),
        payload,
        state: database_1.ScheduledMessageState.SCHEDULED,
    }).save();
    res.json((0, util_2.scheduledMessageJSON)(scheduled, await database_1.User.findOneOrFail({ where: { id: req.user_id } }), channel.guild_id));
});
exports.default = router;
//# sourceMappingURL=index.js.map