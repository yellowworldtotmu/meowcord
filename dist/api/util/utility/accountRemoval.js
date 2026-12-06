"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.MESSAGE_DELETE_BATCH = exports.BULK_ACCOUNT_BATCH = exports.BULK_ACCOUNT_LIMIT = void 0;
exports.endUserSessions = endUserSessions;
exports.deleteAuthoredMessages = deleteAuthoredMessages;
exports.removeAccount = removeAccount;
exports.bulkRemoveAccounts = bulkRemoveAccounts;
const typeorm_1 = require("typeorm");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const schemas_1 = require("@spacebar/schemas");
const adminTargets_1 = require("./adminTargets");
const staffDisable_1 = require("./staffDisable");
exports.BULK_ACCOUNT_LIMIT = 500;
exports.BULK_ACCOUNT_BATCH = 50;
exports.MESSAGE_DELETE_BATCH = 500;
async function endUserSessions(user_ids, origin) {
    if (!user_ids.length)
        return 0;
    const sessions = await database_1.Session.find({ where: { user_id: (0, typeorm_1.In)(user_ids) }, select: { session_id: true } });
    await database_1.Session.delete({ user_id: (0, typeorm_1.In)(user_ids) });
    await Promise.all(sessions.map((session) => (0, util_1.emitEvent)({ session_id: session.session_id, event: "SB_SESSION_REMOVE", origin })));
    return sessions.length;
}
async function deleteAuthoredMessages(author_ids) {
    let deleted = 0;
    if (!author_ids.length)
        return deleted;
    for (;;) {
        const messages = await database_1.Message.find({
            where: { author_id: (0, typeorm_1.In)(author_ids) },
            select: { id: true, channel_id: true, guild_id: true },
            order: { id: "ASC" },
            take: exports.MESSAGE_DELETE_BATCH,
        });
        if (!messages.length)
            return deleted;
        await database_1.Message.delete({ id: (0, typeorm_1.In)(messages.map((message) => message.id)) });
        deleted += messages.length;
        for (const [channel_id, list] of Map.groupBy(messages.filter((message) => message.channel_id), (message) => message.channel_id))
            await (0, util_1.emitEvent)({
                event: "MESSAGE_DELETE_BULK",
                channel_id,
                data: { ids: list.map((message) => message.id), channel_id, guild_id: list[0].guild_id },
            });
    }
}
async function removeAccount(user_id, opts) {
    const user = await database_1.User.findOneOrFail({
        where: { id: user_id },
        select: Object.fromEntries([...schemas_1.PrivateUserProjection, "data", "rights"].map((i) => [i, true])),
    });
    if ((opts.persistInstanceBan ?? true) && !(await database_1.InstanceBan.findOne({ where: { user_id: user.id } })))
        await database_1.InstanceBan.create({
            user_id: user.id,
            reason: opts.reason ?? "<legacy instance ban API - no reason specified>",
        }).save();
    await endUserSessions([user.id], "Account deleted");
    const messages_deleted = await deleteAuthoredMessages([user.id]);
    for (const channel of await user.getDmChannels()) {
        await (0, util_1.emitEvent)({
            event: "CHANNEL_DELETE",
            data: channel.toJSON(),
            channel_id: channel.id,
        });
        await database_1.Recipient.delete({ channel_id: channel.id });
        await database_1.Channel.deleteChannel(channel);
    }
    const groupRecipients = await database_1.Recipient.find({ where: { user_id: user.id }, select: { id: true, channel_id: true } });
    const groupChannels = groupRecipients.length
        ? await database_1.Channel.find({
            where: { id: (0, typeorm_1.In)(groupRecipients.map((recipient) => recipient.channel_id)), type: schemas_1.ChannelType.GROUP_DM },
            select: { id: true, owner_id: true, type: true },
        })
        : [];
    for (const channel of groupChannels) {
        await database_1.Recipient.delete({ channel_id: channel.id, user_id: user.id });
        await (0, util_1.emitEvent)({
            event: "CHANNEL_RECIPIENT_REMOVE",
            data: { user: user.toPublicUser(), channel_id: channel.id },
            channel_id: channel.id,
        });
        const remaining = await database_1.Recipient.find({ where: { channel_id: channel.id } });
        if (!remaining.length) {
            await (0, util_1.emitEvent)({
                event: "CHANNEL_DELETE",
                data: channel.toJSON(),
                channel_id: channel.id,
            });
            await database_1.Channel.deleteChannel(channel);
        }
        else if (channel.owner_id === user.id)
            await database_1.Channel.update({ id: channel.id }, { owner_id: remaining[0].user_id });
    }
    for (const guild of await database_1.Guild.find({ where: { owner_id: user.id } })) {
        const members = await database_1.Member.find({
            where: { guild_id: guild.id, id: (0, typeorm_1.Not)(user.id) },
            relations: { roles: true },
            select: { id: true, roles: { id: true, position: true } },
        });
        const highest = (member) => Math.max(-1, ...member.roles.map((role) => role.position));
        const heir = members.sort((a, b) => highest(b) - highest(a))[0];
        if (!heir) {
            await guild.remove();
            await (0, util_1.dropGuildTags)(guild.id);
            continue;
        }
        guild.owner_id = heir.id;
        await guild.save();
        await database_1.Sticker.update({ guild_id: guild.id, user_id: user.id }, { user_id: heir.id });
        await database_1.Emoji.update({ guild_id: guild.id, user_id: user.id }, { user_id: heir.id });
    }
    for (const member of await database_1.Member.find({ where: { id: user.id }, select: { id: true, guild_id: true } }))
        await database_1.Member.removeFromGuild(member.id, member.guild_id);
    await database_1.UserSettingsProtos.delete({ user_id: user.id });
    await database_1.User.delete({ id: user.id });
    await (0, util_1.emitEvent)({
        event: "USER_DELETE",
        user_id: opts.actor_id,
        data: { user_id: user.id },
    });
    return messages_deleted;
}
async function bulkRemoveAccounts(opts) {
    const ids = [...new Set(opts.user_ids)];
    const users = ids.length ? await database_1.User.find({ where: { id: (0, typeorm_1.In)(ids) }, select: { id: true, rights: true } }) : [];
    const known = new Map(users.map((user) => [user.id, user]));
    const skipped = [];
    const targets = [];
    for (const id of ids) {
        const user = known.get(id);
        if (!user)
            skipped.push({ id, reason: "unknown" });
        else if (id === opts.actor_id)
            skipped.push({ id, reason: "self" });
        else if ((0, adminTargets_1.isProtectedStaffTarget)({ id: opts.actor_id, rights: opts.actor_rights ?? (opts.actor_is_operator ? util_1.Rights.FLAGS.OPERATOR : 0n) }, user))
            skipped.push({ id, reason: "operator" });
        else
            targets.push(id);
    }
    const processed = [];
    let messages_deleted = 0;
    let sessions_ended = 0;
    for (let start = 0; start < targets.length; start += exports.BULK_ACCOUNT_BATCH) {
        const batch = targets.slice(start, start + exports.BULK_ACCOUNT_BATCH);
        if (opts.action === "disable") {
            await database_1.User.update({ id: (0, typeorm_1.In)(batch) }, (0, staffDisable_1.staffDisableColumns)());
            sessions_ended += await endUserSessions(batch, "Account disabled");
            if (opts.delete_messages)
                messages_deleted += await deleteAuthoredMessages(batch);
            processed.push(...batch);
            continue;
        }
        for (const id of batch)
            await removeAccount(id, { actor_id: opts.actor_id, reason: opts.reason, persistInstanceBan: opts.ban }).then((count) => {
                messages_deleted += count;
                processed.push(id);
            }, (error) => {
                console.error(`[Admin] Couldn't delete user ${id}`, error);
                skipped.push({ id, reason: "failed" });
            });
    }
    return { processed, skipped, messages_deleted, sessions_ended };
}
//# sourceMappingURL=accountRemoval.js.map