"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.publishUserMessage = publishUserMessage;
const Sql_1 = require("@spacebar/database/Sql");
const polls_1 = require("../utility/polls");
const database_1 = require("@spacebar/database");
const typeorm_1 = require("typeorm");
const util_1 = require("@spacebar/util");
const schemas_1 = require("@spacebar/schemas");
const Message_1 = require("./Message");
const DirectMessage_1 = require("./DirectMessage");
const Thread_1 = require("./Thread");
const Slowmode_1 = require("./Slowmode");
const safety_1 = require("../utility/safety");
async function publishUserMessage(opts) {
    const { channel, user_id, body, message_id, attachments, permission } = opts;
    const last_message_id = channel.last_message_id || null;
    const embeds = body.embeds || [];
    if (body.embed)
        embeds.push(body.embed);
    const message = await (0, Message_1.handleMessage)({
        ...body,
        interaction: undefined,
        interaction_metadata: undefined,
        flags: util_1.MessageFlags.settable(body.flags, util_1.MessageFlags.USER_SETTABLE, body.message_reference?.type === schemas_1.MessageReferenceType.FORWARD),
        id: message_id,
        type: 0,
        pinned: false,
        author_id: user_id,
        embeds,
        channel_id: channel.id,
        attachments,
        timestamp: new Date(),
    }, { channel, permission, deferChannelUpdates: true });
    Object.assign(message, { edited_timestamp: null });
    if (opts.authorship)
        message.authorship = opts.authorship;
    if (message.guild_id) {
        if (!message.member) {
            message.member = await database_1.Member.findOneOrFail({
                where: { id: user_id, guild_id: message.guild_id },
                relations: { roles: true },
            });
            message.member.clean_data();
        }
        Object.assign(message.member, {
            roles: message.member.roles.filter((x) => x.id != x.guild_id).map((x) => x.id),
        });
        if (message.attachments?.length)
            await (0, safety_1.applyExplicitContentFilter)(message, channel, message.member.roles.length > 0, opts.attachmentHashes);
    }
    const authorPermission = permission ?? (channel.guild_id && channel.rate_limit_per_user ? await (0, util_1.getPermission)(user_id, channel.guild_id, channel) : util_1.Permissions.NONE);
    const ephemeral = (message.flags & (1 << 6)) !== 0;
    const updateThreadCounters = !ephemeral && channel.isThread() && message.type !== schemas_1.MessageType.THREAD_STARTER_MESSAGE && message.id !== channel.id;
    const nonce = body.nonce === undefined || body.nonce === null ? undefined : String(body.nonce);
    const duplicateId = await (0, Slowmode_1.persistWithMessageSlowmode)(channel, user_id, authorPermission, async (manager) => {
        message.timestamp = new Date();
        const readStates = manager?.getRepository(database_1.ReadState) ?? database_1.ReadState.getRepository();
        const members = manager?.getRepository(database_1.Member) ?? database_1.Member.getRepository();
        const channels = manager?.getRepository(database_1.Channel) ?? database_1.Channel.getRepository();
        const writes = [
            () => (manager ? manager.save(message) : message.save()),
            () => readStates.query(`INSERT INTO read_states (id, channel_id, user_id, last_message_id, mention_count)
                 VALUES ($1, $2, $3, $4, 0)
                 ON CONFLICT (channel_id, user_id) DO UPDATE SET
                     last_message_id = ${(0, Sql_1.sqlGreatest)("COALESCE(read_states.last_message_id, EXCLUDED.last_message_id)", "EXCLUDED.last_message_id")},
                     mention_count = 0`, [util_1.Snowflake.generate(), channel.id, user_id, message.id]),
            () => (message.guild_id ? database_1.Member.advanceLastMessage(user_id, message.guild_id, message.id, members.manager) : undefined),
            () => (!ephemeral ? database_1.Channel.advanceLastMessage(channel.id, message.id, channels.manager) : undefined),
        ];
        if (manager)
            for (const write of writes)
                await write();
        else
            await Promise.all(writes.map((write) => write()));
        if (updateThreadCounters) {
            await channels.increment({ id: channel.id }, "message_count", 1);
            await channels.increment({ id: channel.id }, "total_message_sent", 1);
        }
        return null;
    }, nonce
        ? {
            key: `message-nonce:${channel.id}:${user_id}:${nonce}`,
            find: async (manager) => (await manager.findOne(database_1.Message, {
                where: { nonce, channel_id: channel.id, author_id: user_id, timestamp: (0, typeorm_1.MoreThan)(new Date(Date.now() - 5 * 60 * 1000)) },
                select: { id: true },
            }))?.id ?? null,
        }
        : undefined);
    if (duplicateId)
        return database_1.Message.findOneOrFail({
            where: { id: duplicateId },
            relations: { author: true, attachments: true, mentions: true, mention_roles: true, sticker_items: true },
        });
    (0, polls_1.scheduleSavedPoll)(message);
    if (!ephemeral)
        channel.last_message_id = message.id;
    if (updateThreadCounters) {
        channel.message_count = (channel.message_count ?? 0) + 1;
        channel.total_message_sent = (channel.total_message_sent ?? 0) + 1;
    }
    await (0, DirectMessage_1.reopenDirectMessage)(channel, user_id, { last_message_id });
    if (channel.isThread())
        await (0, Thread_1.onThreadMessage)(channel, user_id, message.mentions?.map((user) => user.id));
    await (0, util_1.emitEvent)({
        event: "MESSAGE_CREATE",
        channel_id: channel.id,
        data: { ...message.toJSON(), nonce: message.nonce ?? undefined },
    });
    (0, Message_1.postHandleMessage)(message, permission).catch((e) => console.error("[Message] post-message handler failed", e));
    return message;
}
//# sourceMappingURL=UserMessage.js.map