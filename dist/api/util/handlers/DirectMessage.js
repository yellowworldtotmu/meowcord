"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.assertCanSendDirectMessage = assertCanSendDirectMessage;
exports.reopenDirectMessage = reopenDirectMessage;
const typeorm_1 = require("typeorm");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const schemas_1 = require("@spacebar/schemas");
async function assertCanSendDirectMessage(channel, senderId) {
    if (channel.type !== schemas_1.ChannelType.DM)
        return [];
    const recipientId = channel.recipients?.find((r) => r.user_id !== senderId)?.user_id;
    if (!recipientId)
        return [];
    const loaded = new Map(channel.recipients?.flatMap((r) => (r.user?.id === r.user_id ? [[r.user_id, r.user]] : [])));
    const findUser = (id) => (loaded.has(id) ? loaded.get(id) : database_1.User.findOne({ where: { id }, select: { id: true, bot: true, system: true, flags: true } }));
    const target = await findUser(recipientId);
    let officialReply = false;
    if (target?.system || (Number(target?.flags ?? 0) & Number(schemas_1.UserFlags.FLAGS.SYSTEM)) !== 0) {
        const members = channel.recipients?.map((recipient) => recipient.user_id) ?? [];
        if (channel.guild_id || members.length !== 2 || !members.includes(senderId) || new Set(members).size !== 2)
            throw util_1.DiscordApiErrors.CANNOT_MESSAGE_USER;
        const { getSystemAccount } = await import("../utility/systemAccounts.js");
        officialReply = recipientId === (await getSystemAccount("official")).id;
        if (!officialReply)
            throw util_1.DiscordApiErrors.CANNOT_MESSAGE_USER;
    }
    const relationships = await database_1.Relationship.find({
        where: [
            { from_id: senderId, to_id: recipientId },
            { from_id: recipientId, to_id: senderId },
        ],
    });
    if (relationships.some((r) => r.type === schemas_1.RelationshipType.BLOCKED))
        throw util_1.DiscordApiErrors.CANNOT_MESSAGE_USER;
    if (officialReply || relationships.some((r) => r.type === schemas_1.RelationshipType.FRIEND))
        return [];
    const [sender, recipient] = await Promise.all([senderId, recipientId].map(findUser));
    if (!sender || !recipient || sender.system || recipient.system || recipient.bot)
        return [];
    const senderGuilds = (await database_1.Member.find({ where: { id: senderId }, select: { guild_id: true } })).map((m) => m.guild_id);
    if (!senderGuilds.length)
        throw util_1.DiscordApiErrors.CANNOT_MESSAGE_USER;
    const mutualGuilds = (await database_1.Member.find({
        where: { id: recipientId, guild_id: (0, typeorm_1.In)(senderGuilds) },
        select: { guild_id: true },
    })).map((m) => m.guild_id);
    if (!mutualGuilds.length)
        throw util_1.DiscordApiErrors.CANNOT_MESSAGE_USER;
    const restricted = new Set((await database_1.UserSettingsProtos.findOne({ where: { user_id: recipientId } }))?.userSettings?.privacy?.restrictedGuildIds?.map(String) ?? []);
    if (mutualGuilds.every((id) => restricted.has(id)))
        throw util_1.DiscordApiErrors.CANNOT_MESSAGE_USER;
    return mutualGuilds.filter((id) => !restricted.has(id));
}
async function isMessageRequest(channelId, recipientId, senderId) {
    const friends = await database_1.Relationship.exists({
        where: { from_id: recipientId, to_id: senderId, type: schemas_1.RelationshipType.FRIEND },
    });
    if (friends)
        return false;
    return !(await database_1.Message.exists({ where: { channel_id: channelId, author_id: recipientId } }));
}
// neverMessageRequest: for messages the server itself sends (official notices), which must not land in message requests
async function reopenDirectMessage(channel, senderId, { neverMessageRequest = false, last_message_id } = {}) {
    if (!channel.isDm())
        return;
    const sender = channel.recipients?.find((recipient) => recipient.user_id === senderId);
    const closed = channel.recipients?.filter((recipient) => recipient.closed) ?? [];
    if (!sender?.message_request_timestamp && !closed.length)
        return;
    const users = channel.recipients?.every((recipient) => recipient.user?.id === recipient.user_id)
        ? new Map(channel.recipients.map((recipient) => [recipient.user_id, recipient.user]))
        : undefined;
    const channelDto = await util_1.DmChannelDTO.from(channel, [], undefined, users);
    if (last_message_id !== undefined)
        channelDto.last_message_id = last_message_id;
    if (sender?.message_request_timestamp) {
        sender.message_request_timestamp = null;
        await Promise.all([
            sender.save(),
            (0, util_1.emitEvent)({
                event: "CHANNEL_UPDATE",
                data: {
                    ...channelDto.excludedRecipients([senderId]),
                    is_message_request: false,
                    is_message_request_timestamp: null,
                    is_spam: false,
                },
                user_id: senderId,
            }),
        ]);
    }
    await Promise.all(closed.map(async (recipient) => {
        recipient.closed = false;
        if (!neverMessageRequest && channel.type === schemas_1.ChannelType.DM && recipient.user_id !== senderId && (await isMessageRequest(channel.id, recipient.user_id, senderId)))
            recipient.message_request_timestamp = new Date();
        await recipient.save();
        await (0, util_1.emitEvent)({
            event: "CHANNEL_CREATE",
            data: {
                ...channelDto.excludedRecipients([recipient.user_id]),
                is_message_request: !!recipient.message_request_timestamp,
                is_message_request_timestamp: recipient.message_request_timestamp?.toISOString() ?? null,
                is_spam: false,
            },
            user_id: recipient.user_id,
        });
    }));
}
//# sourceMappingURL=DirectMessage.js.map