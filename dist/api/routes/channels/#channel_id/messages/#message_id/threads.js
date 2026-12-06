"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const util_1 = require("@spacebar/api/util");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const util_2 = require("@spacebar/util");
const schemas_1 = require("@spacebar/schemas");
const router = (0, express_1.Router)({ mergeParams: true });
router.post("/", (0, middlewares_1.route)({
    requestBody: "MessageThreadCreationSchema",
    permission: "CREATE_PUBLIC_THREADS",
    responses: {
        201: {},
        403: {},
    },
}), async (req, res) => {
    const { message_id, channel_id } = req.params;
    const body = req.body;
    const [message, channel] = await Promise.all([
        database_1.Message.findOneOrFail({
            where: { id: message_id, channel_id },
            relations: { author: true, attachments: true, thread: true },
        }),
        database_1.Channel.findOneOrFail({ where: { id: channel_id } }),
    ]);
    if (message.thread_id || (await database_1.Channel.existsBy({ id: message.id })))
        throw util_2.DiscordApiErrors.THREAD_ALREADY_CREATED_FOR_THIS_MESSAGE;
    const { thread, member } = await (0, util_1.createThread)({
        id: message.id,
        parent: channel,
        user_id: req.user_id,
        name: body.name,
        type: channel.type === schemas_1.ChannelType.GUILD_NEWS ? schemas_1.ChannelType.GUILD_NEWS_THREAD : schemas_1.ChannelType.GUILD_PUBLIC_THREAD,
        auto_archive_duration: body.auto_archive_duration,
        rate_limit_per_user: body.rate_limit_per_user,
        reason: req.headers["x-audit-log-reason"],
    });
    await (0, util_1.sendMessage)({
        channel_id: thread.id,
        type: schemas_1.MessageType.THREAD_STARTER_MESSAGE,
        message_reference: {
            message_id: message.id,
            channel_id: channel.id,
            guild_id: channel.guild_id,
        },
        author_id: req.user_id,
    });
    await database_1.Message.update({ id: message.id }, { thread: { id: thread.id }, flags: message.flags | Number(util_2.MessageFlags.FLAGS.HAS_THREAD) });
    message.thread = thread;
    message.thread_id = thread.id;
    message.flags |= Number(util_2.MessageFlags.FLAGS.HAS_THREAD);
    await (0, util_2.emitEvent)({
        event: "MESSAGE_UPDATE",
        channel_id: message.channel_id,
        data: message.toJSON(),
    });
    return res.status(201).json({ ...thread.toJSON(), member: member.toJSON() });
});
exports.default = router;
//# sourceMappingURL=threads.js.map