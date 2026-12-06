"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.threadAuditState = exports.AUTO_ARCHIVE_DURATION_ERROR = exports.AUTO_ARCHIVE_DURATIONS = exports.THREAD_TYPES = void 0;
exports.createThread = createThread;
exports.emitThreadUpdate = emitThreadUpdate;
exports.setThreadArchived = setThreadArchived;
exports.onThreadMessage = onThreadMessage;
exports.archiveInactiveThreads = archiveInactiveThreads;
exports.startThreadArchiver = startThreadArchiver;
exports.threadSearchExtras = threadSearchExtras;
const Sql_1 = require("@spacebar/database/Sql");
const instanceAutomod_1 = require("../utility/instanceAutomod");
const ProcessLifecycle_1 = require("../../../util/util/ProcessLifecycle");
const typeorm_1 = require("typeorm");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const schemas_1 = require("@spacebar/schemas");
const HTTPError_1 = require("lambert-server/HTTPError");
exports.THREAD_TYPES = [schemas_1.ChannelType.GUILD_NEWS_THREAD, schemas_1.ChannelType.GUILD_PUBLIC_THREAD, schemas_1.ChannelType.GUILD_PRIVATE_THREAD];
exports.AUTO_ARCHIVE_DURATIONS = [60, 1440, 4320, 10080];
exports.AUTO_ARCHIVE_DURATION_ERROR = {
    code: "BASE_TYPE_CHOICES",
    message: "Value must be one of {60, 1440, 4320, 10080}.",
};
const threadAuditState = (channel) => ({
    name: channel.name,
    type: channel.type,
    archived: channel.thread_metadata?.archived,
    locked: channel.thread_metadata?.locked,
    auto_archive_duration: channel.thread_metadata?.auto_archive_duration,
    invitable: channel.thread_metadata?.invitable,
    rate_limit_per_user: channel.rate_limit_per_user,
    flags: channel.flags,
    applied_tags: channel.applied_tags,
});
exports.threadAuditState = threadAuditState;
async function createThread(opts) {
    const { parent, user_id, type } = opts;
    const name = opts.name?.trim();
    if (!name)
        throw new HTTPError_1.HTTPError("Thread name cannot be empty.", 400);
    if (opts.name.length > 100)
        throw (0, util_1.FieldErrors)({
            name: { code: "BASE_TYPE_BAD_LENGTH", message: "Must be between 1 and 100 in length." },
        });
    if (opts.auto_archive_duration != null && !exports.AUTO_ARCHIVE_DURATIONS.includes(Number(opts.auto_archive_duration)))
        throw (0, util_1.FieldErrors)({ auto_archive_duration: exports.AUTO_ARCHIVE_DURATION_ERROR });
    for (const character of util_1.InvisibleCharacters)
        if (name === character)
            throw new HTTPError_1.HTTPError("Thread name cannot include invalid characters", 400);
    await (0, instanceAutomod_1.enforceNameAutomod)({ user_id, name, field: "name", source: "thread_name", guild_id: parent.guild_id, channel_id: parent.id });
    if (parent.threadOnly()) {
        if (type !== schemas_1.ChannelType.GUILD_PUBLIC_THREAD)
            throw util_1.DiscordApiErrors.CANNOT_EXECUTE_ON_THIS_CHANNEL_TYPE;
    }
    else if (parent.type === schemas_1.ChannelType.GUILD_NEWS) {
        if (type !== schemas_1.ChannelType.GUILD_NEWS_THREAD)
            throw util_1.DiscordApiErrors.CANNOT_EXECUTE_ON_THIS_CHANNEL_TYPE;
    }
    else if (parent.type === schemas_1.ChannelType.GUILD_TEXT) {
        if (type !== schemas_1.ChannelType.GUILD_PUBLIC_THREAD && type !== schemas_1.ChannelType.GUILD_PRIVATE_THREAD)
            throw util_1.DiscordApiErrors.CANNOT_EXECUTE_ON_THIS_CHANNEL_TYPE;
    }
    else
        throw util_1.DiscordApiErrors.CANNOT_EXECUTE_ON_THIS_CHANNEL_TYPE;
    const now = new Date().toISOString();
    const auto_archive_duration = exports.AUTO_ARCHIVE_DURATIONS.includes(Number(opts.auto_archive_duration))
        ? Number(opts.auto_archive_duration)
        : (parent.default_auto_archive_duration ?? (parent.threadOnly() ? 10080 : 4320));
    const thread = database_1.Channel.create({
        id: opts.id ?? util_1.Snowflake.generate(),
        created_at: new Date(),
        type,
        name,
        guild_id: parent.guild_id,
        parent_id: parent.id,
        owner_id: user_id,
        nsfw: parent.nsfw,
        flags: 0,
        permission_overwrites: [],
        rate_limit_per_user: (parent.threadOnly() ? undefined : opts.rate_limit_per_user) ?? parent.default_thread_rate_limit_per_user ?? 0,
        applied_tags: opts.applied_tags ?? [],
        member_count: 1,
        message_count: 0,
        total_message_sent: 0,
        thread_metadata: {
            archived: false,
            auto_archive_duration,
            archive_timestamp: now,
            create_timestamp: now,
            locked: false,
            ...(type === schemas_1.ChannelType.GUILD_PRIVATE_THREAD ? { invitable: opts.invitable ?? true } : {}),
        },
    });
    await thread.save();
    const guildMember = await database_1.Member.findOneOrFail({
        where: { id: user_id, guild_id: parent.guild_id },
        select: { index: true, id: true },
    });
    const member = await database_1.ThreadMember.create({
        id: thread.id,
        user_id,
        member_idx: guildMember.index,
        join_timestamp: new Date(),
        muted: false,
        flags: database_1.ThreadMemberFlags.HAS_INTERACTED,
    }).save();
    await database_1.AuditLog.log({
        guild_id: thread.guild_id,
        user_id,
        action_type: schemas_1.AuditLogEvents.THREAD_CREATE,
        target_id: thread.id,
        changes: database_1.AuditLog.diff({}, (0, exports.threadAuditState)(thread), database_1.AuditLog.threadKeys),
        reason: opts.reason,
    });
    if (parent.threadOnly()) {
        parent.last_message_id = thread.id;
        await database_1.Channel.update({ id: parent.id }, { last_message_id: thread.id });
    }
    const data = { ...thread.toJSON(), newly_created: true };
    const transaction_id = util_1.Snowflake.generate();
    await (0, util_1.emitEvent)({
        event: "THREAD_CREATE",
        data,
        ...(thread.isPrivateThread() ? { user_id } : { channel_id: parent.id }),
    });
    const membersUpdate = {
        id: thread.id,
        guild_id: thread.guild_id,
        member_count: 1,
        added_members: [member.toJSON()],
    };
    await Promise.all([
        (0, util_1.emitEvent)({
            event: "THREAD_MEMBERS_UPDATE",
            data: membersUpdate,
            user_id,
            transaction_id,
        }),
        (0, util_1.emitEvent)({
            event: "THREAD_MEMBERS_UPDATE",
            data: membersUpdate,
            channel_id: thread.id,
            transaction_id,
        }),
    ]);
    return { thread, member };
}
async function emitThreadUpdate(thread) {
    await (0, util_1.emitEvent)({
        event: "THREAD_UPDATE",
        data: thread.toJSON(),
        ...(thread.isPrivateThread() ? { channel_id: thread.id } : { channel_id: thread.parent_id }),
    });
}
async function setThreadArchived(thread, archived) {
    if (!thread.thread_metadata)
        return;
    thread.thread_metadata = {
        ...thread.thread_metadata,
        archived,
        archive_timestamp: new Date().toISOString(),
    };
    if (archived)
        thread.flags &= ~Number(util_1.ChannelFlags.FLAGS.PINNED);
    await database_1.Channel.update({ id: thread.id }, { thread_metadata: thread.thread_metadata, flags: thread.flags });
}
async function onThreadMessage(thread, user_id, mentioned_ids = []) {
    if (thread.thread_metadata?.archived) {
        await setThreadArchived(thread, false);
        await emitThreadUpdate(thread);
    }
    await database_1.ThreadMember.join(thread, user_id);
    const candidates = [...new Set(mentioned_ids)].filter((id) => id !== user_id);
    if (!candidates.length || !thread.guild_id || !thread.parent_id)
        return;
    if (thread.isPrivateThread() && !thread.thread_metadata?.invitable && thread.owner_id !== user_id) {
        const permission = await (0, util_1.getPermission)(user_id, thread.guild_id, thread.parent_id);
        if (!permission.has("MANAGE_THREADS") || !permission.mfaSatisfied("MANAGE_THREADS"))
            return;
    }
    const members = await database_1.Member.find({
        where: { guild_id: thread.guild_id, id: (0, typeorm_1.In)(candidates) },
        select: { id: true },
    });
    for (const { id } of members) {
        const permission = await (0, util_1.getPermission)(id, thread.guild_id, thread.parent_id).catch(() => undefined);
        if (!permission?.has("VIEW_CHANNEL"))
            continue;
        await database_1.ThreadMember.join(thread, id, database_1.ThreadMemberFlags.NONE);
    }
}
let stopping = false;
let workerTimer;
let archiving;
function archiveInactiveThreads(until = Infinity) {
    if (stopping)
        return archiving ?? Promise.resolve();
    if (archiving)
        return archiving;
    archiving = archiveInactiveThreadsOnce(until).finally(() => {
        archiving = undefined;
    });
    return archiving;
}
const ARCHIVE_SCAN_BATCH = 500;
const activeThreadClause = (alias) => ((0, Sql_1.isSqlite)() ? `${alias}thread_metadata ->> 'archived' = 0` : `(${alias}thread_metadata ->> 'archived')::boolean = false`);
async function archiveInactiveThreadsOnce(until) {
    const now = Date.now();
    let after;
    for (;;) {
        if (stopping || Date.now() >= until)
            return;
        const query = database_1.Channel.createQueryBuilder("channel")
            .select(["channel.id", "channel.flags", "channel.last_message_id", "channel.thread_metadata"])
            .where("channel.type IN (:...types)", { types: exports.THREAD_TYPES })
            .andWhere(activeThreadClause("channel."));
        if (after)
            query.andWhere("channel.id > :after", { after });
        const page = await query.orderBy("channel.id", "ASC").limit(ARCHIVE_SCAN_BATCH).getMany();
        for (const candidate of page) {
            if (stopping || Date.now() >= until)
                return;
            const meta = candidate.thread_metadata;
            if (candidate.flags & Number(util_1.ChannelFlags.FLAGS.PINNED))
                continue;
            const lastMessage = candidate.last_message_id ? util_1.Snowflake.deconstruct(candidate.last_message_id).timestamp : 0;
            const lastActivity = Math.max(lastMessage, new Date(meta.archive_timestamp).getTime(), new Date(meta.create_timestamp ?? 0).getTime());
            if (now - lastActivity < (meta.auto_archive_duration || 4320) * 60_000)
                continue;
            const thread = await database_1.Channel.findOne({ where: { id: candidate.id } });
            if (!thread?.thread_metadata || thread.thread_metadata.archived)
                continue;
            const metadata = { ...thread.thread_metadata, archived: true, archive_timestamp: new Date().toISOString() };
            const flags = thread.flags & ~Number(util_1.ChannelFlags.FLAGS.PINNED);
            const claimed = await database_1.Channel.createQueryBuilder()
                .update(database_1.Channel)
                .set({ thread_metadata: metadata, flags })
                .where("id = :id", { id: thread.id })
                .andWhere(activeThreadClause(""))
                .execute();
            if (!claimed.affected)
                continue;
            thread.thread_metadata = metadata;
            thread.flags = flags;
            await emitThreadUpdate(thread);
        }
        if (page.length < ARCHIVE_SCAN_BATCH)
            return;
        after = page.at(-1).id;
    }
}
function startThreadArchiver() {
    if (workerTimer || stopping)
        return workerTimer;
    const run = () => archiveInactiveThreads().catch((error) => console.error("[Threads] auto-archive failed", error));
    const initial = setTimeout(run, 10_000);
    workerTimer = setInterval(run, 60_000);
    ProcessLifecycle_1.ProcessLifecycle.eventEmitter.once("stopping", async () => {
        stopping = true;
        clearTimeout(initial);
        clearInterval(workerTimer);
        await Promise.allSettled(archiving ? [archiving] : []);
    });
    return workerTimer;
}
async function threadSearchExtras(threads, user_id) {
    const ids = threads.map((t) => t.id);
    if (!ids.length)
        return {
            members: [],
            first_messages: [],
            most_recent_messages: [],
            owners: new Map(),
        };
    const guild_id = threads[0].guild_id;
    const lastIds = threads.map((t) => t.last_message_id).filter((x) => !!x && !ids.includes(x));
    const messageRelations = {
        author: true,
        attachments: true,
        sticker_items: true,
        mentions: true,
        mention_roles: true,
    };
    const [members, firstMessages, recentMessages, owners] = await Promise.all([
        database_1.ThreadMember.find({ where: { id: (0, typeorm_1.In)(ids), user_id } }),
        database_1.Message.find({ where: { id: (0, typeorm_1.In)(ids) }, relations: messageRelations }),
        lastIds.length ? database_1.Message.find({ where: { id: (0, typeorm_1.In)(lastIds) }, relations: messageRelations }) : Promise.resolve([]),
        database_1.Member.find({
            where: {
                guild_id,
                id: (0, typeorm_1.In)([...new Set(threads.map((t) => t.owner_id).filter((x) => !!x))]),
            },
            relations: { user: true, roles: true },
        }),
    ]);
    return {
        members: members.map((m) => m.toJSON()),
        first_messages: firstMessages.map((m) => m.toPublicJSON(user_id)),
        most_recent_messages: recentMessages.map((m) => m.toPublicJSON(user_id)),
        owners: new Map(owners.map((o) => [o.id, { ...o.toPublicMember(), roles: o.roles.filter((r) => r.id !== guild_id).map((r) => r.id) }])),
    };
}
//# sourceMappingURL=Thread.js.map