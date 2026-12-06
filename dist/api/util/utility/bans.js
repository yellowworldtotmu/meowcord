"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.MAX_BAN_DELETE_SECONDS = void 0;
exports.banDeleteSeconds = banDeleteSeconds;
exports.bannableUsers = bannableUsers;
exports.assertOutranks = assertOutranks;
exports.banHierarchy = banHierarchy;
exports.banUsers = banUsers;
exports.banUser = banUser;
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const schemas_1 = require("@spacebar/schemas");
const typeorm_1 = require("typeorm");
exports.MAX_BAN_DELETE_SECONDS = 604800;
function banDeleteSeconds(body) {
    const seconds = body.delete_message_seconds != null ? Number(body.delete_message_seconds) : body.delete_message_days != null ? Number(body.delete_message_days) * 86400 : 0;
    if (!Number.isFinite(seconds) || seconds < 0 || seconds > exports.MAX_BAN_DELETE_SECONDS)
        throw (0, util_1.FieldErrors)({
            [body.delete_message_seconds != null ? "delete_message_seconds" : "delete_message_days"]: {
                code: "NUMBER_TYPE_MAX",
                message: body.delete_message_seconds != null ? "int value should be less than or equal to 604800." : "int value should be less than or equal to 7.",
            },
        });
    return Math.floor(seconds);
}
const highestPosition = (member, guild_id) => Math.max(0, ...(member?.roles ?? []).filter((role) => role.id !== guild_id).map((role) => role.position));
async function bannableUsers(guild_id, actor_id, target_ids) {
    const guild = await database_1.Guild.findOneOrFail({
        where: { id: guild_id },
        select: { id: true, owner_id: true },
    });
    const candidates = target_ids.filter((id) => id !== guild.owner_id && (guild.owner_id === actor_id || id !== actor_id));
    if (guild.owner_id === actor_id || !candidates.length)
        return candidates;
    const members = await database_1.Member.find({
        where: { guild_id, id: (0, typeorm_1.In)([actor_id, ...candidates]) },
        relations: { roles: true },
    });
    const byId = new Map(members.map((member) => [member.id, member]));
    const actorHighest = highestPosition(byId.get(actor_id), guild_id);
    return candidates.filter((id) => !byId.has(id) || highestPosition(byId.get(id), guild_id) < actorHighest);
}
async function assertOutranks(guild_id, actor_id, target_id) {
    if (!(await bannableUsers(guild_id, actor_id, [target_id])).length)
        throw util_1.DiscordApiErrors.MISSING_PERMISSIONS;
}
async function banHierarchy(guild_id, actor_id) {
    return async (target_id) => (await bannableUsers(guild_id, actor_id, [target_id])).length > 0;
}
async function deleteRecentMessages(guild_id, user_ids, seconds) {
    if (!seconds || !user_ids.length)
        return;
    const messages = await database_1.Message.find({
        where: {
            guild_id,
            author_id: (0, typeorm_1.In)(user_ids),
            timestamp: (0, typeorm_1.MoreThan)(new Date(Date.now() - seconds * 1000)),
        },
        select: { id: true, channel_id: true },
    });
    if (!messages.length)
        return;
    await database_1.Message.delete(messages.map((message) => message.id));
    for (const [channel_id, list] of Map.groupBy(messages, (message) => message.channel_id))
        await (0, util_1.emitEvent)({
            event: "MESSAGE_DELETE_BULK",
            channel_id,
            data: { ids: list.map((m) => m.id), channel_id, guild_id },
        });
}
async function banUsers(opts) {
    const { guild_id, executor_id, reason, ip, delete_message_seconds } = opts;
    const user_ids = [...new Set(opts.user_ids)];
    if (!user_ids.length)
        return { banned: [], unknown: [] };
    const [users, existing, members] = await Promise.all([
        database_1.User.find({
            where: { id: (0, typeorm_1.In)(user_ids) },
            select: Object.fromEntries(schemas_1.PublicUserProjection.map((key) => [key, true])),
        }),
        database_1.Ban.find({ where: { guild_id, user_id: (0, typeorm_1.In)(user_ids) }, select: { id: true, user_id: true } }),
        database_1.Member.find({
            where: { guild_id, id: (0, typeorm_1.In)(user_ids) },
            select: { id: true, guild_id: true, joined_at: true },
        }),
    ]);
    const known = new Set(users.map((user) => user.id));
    const already = new Set(existing.map((ban) => ban.user_id));
    const targets = users.filter((user) => !already.has(user.id));
    const unknown = user_ids.filter((id) => !known.has(id));
    if (!targets.length)
        return { banned: [], unknown };
    const targetIds = new Set(targets.map((user) => user.id));
    const leaving = members.filter((member) => targetIds.has(member.id));
    const bots = new Set(targets.filter((user) => user.bot).map((user) => user.id));
    const humans = leaving.filter((member) => !bots.has(member.id));
    await database_1.Ban.insert(targets.map((user) => ({
        id: util_1.Snowflake.generate(),
        user_id: user.id,
        guild_id,
        executor_id,
        reason,
        ip,
    })));
    for (const member of leaving.filter((member) => bots.has(member.id)))
        await database_1.Member.removeFromGuild(member.id, guild_id);
    if (humans.length) {
        for (const member of humans)
            await database_1.VoiceChannels.move(guild_id, member.id, null);
        await database_1.Member.delete({ guild_id, id: (0, typeorm_1.In)(humans.map((member) => member.id)) });
        await (0, util_1.dropGuildTags)(guild_id, humans.map((member) => member.id));
        await database_1.Guild.decrement({ id: guild_id }, "member_count", humans.length);
        database_1.GuildInsights.recordLeave(guild_id, ...humans.map((member) => member.joined_at));
    }
    await deleteRecentMessages(guild_id, [...targetIds], delete_message_seconds);
    await database_1.AuditLog.logMany(targets.map((user) => ({
        guild_id,
        user_id: executor_id,
        action_type: schemas_1.AuditLogEvents.MEMBER_BAN_ADD,
        target_id: user.id,
        reason,
        options: delete_message_seconds ? { delete_member_days: String(Math.round(delete_message_seconds / 86400)) } : undefined,
    })));
    const publicUsers = new Map(targets.map((user) => [user.id, user.toPublicUser()]));
    await Promise.all([
        ...humans.flatMap((member) => [
            (0, util_1.emitEvent)({
                event: "GUILD_DELETE",
                data: { id: guild_id },
                user_id: member.id,
            }),
            (0, util_1.emitEvent)({
                event: "GUILD_MEMBER_REMOVE",
                data: { guild_id, user: publicUsers.get(member.id) },
                guild_id,
            }),
        ]),
        ...targets.map((user) => (0, util_1.emitEvent)({
            event: "GUILD_BAN_ADD",
            data: {
                guild_id,
                user: publicUsers.get(user.id),
                delete_message_secs: delete_message_seconds,
            },
            guild_id,
        })),
    ]);
    return { banned: [...targetIds], unknown };
}
async function banUser(opts) {
    const { banned, unknown } = await banUsers({ ...opts, user_ids: [opts.user_id] });
    if (unknown.length)
        throw util_1.DiscordApiErrors.UNKNOWN_USER;
    return banned.length > 0;
}
//# sourceMappingURL=bans.js.map