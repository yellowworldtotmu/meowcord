"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.listArchivedThreads = void 0;
const util_1 = require("@spacebar/api/util");
const express_1 = require("express");
const typeorm_1 = require("typeorm");
const util_2 = require("@spacebar/api/util");
const middlewares_1 = require("@spacebar/api/middlewares");
const federationAuthorship_1 = require("@spacebar/api/util/utility/federationAuthorship");
const database_1 = require("@spacebar/database");
const util_3 = require("@spacebar/util");
const schemas_1 = require("@spacebar/schemas");
const messages_1 = require("./messages");
const router = (0, express_1.Router)({ mergeParams: true });
router.post("/", messages_1.messageUpload.any(), middlewares_1.parsePayloadJson, (0, middlewares_1.route)({
    requestBody: "ThreadCreationSchema",
    permission: "VIEW_CHANNEL",
    responses: {
        201: {},
        403: {},
    },
}), async (req, res) => {
    const { channel_id } = req.params;
    const body = req.body;
    const channel = await database_1.Channel.findOneOrFail({
        where: { id: channel_id },
        relations: { available_tags: true },
    });
    let type;
    if (channel.threadOnly()) {
        req.permission.hasThrow("SEND_MESSAGES");
        if (!body.message)
            throw (0, util_3.FieldErrors)({
                message: { code: "BASE_TYPE_REQUIRED", message: "This field is required" },
            });
        type = schemas_1.ChannelType.GUILD_PUBLIC_THREAD;
        const tags = new Map((channel.available_tags ?? []).map((tag) => [tag.id, tag]));
        const applied = [...new Set(body.applied_tags ?? [])];
        if (!applied.length && channel.flags & Number(util_3.ChannelFlags.FLAGS.REQUIRE_TAG) && !req.permission.hasWithMfa("MANAGE_THREADS"))
            throw (0, util_3.FieldErrors)({
                applied_tags: {
                    code: "TAG_REQUIRED",
                    message: "A tag is required to create a forum post in this channel",
                },
            });
        if (applied.length > 5)
            throw (0, util_3.FieldErrors)({
                applied_tags: { code: "BASE_TYPE_MAX_LENGTH", message: "Must be 5 or fewer in length." },
            });
        const bad = applied.find((tag) => !tags.has(tag));
        if (bad)
            throw (0, util_3.FieldErrors)({ applied_tags: { code: "INVALID_TAG", message: `Invalid tag ${bad}` } });
        if (applied.some((tag) => tags.get(tag)?.moderated))
            req.permission.hasThrow("MANAGE_THREADS");
        body.applied_tags = applied;
    }
    else {
        type = body.type ?? schemas_1.ChannelType.GUILD_PRIVATE_THREAD;
        if (type === schemas_1.ChannelType.GUILD_PUBLIC_THREAD && channel.type === schemas_1.ChannelType.GUILD_NEWS)
            type = schemas_1.ChannelType.GUILD_NEWS_THREAD;
        req.permission.hasThrow(type === schemas_1.ChannelType.GUILD_PRIVATE_THREAD ? "CREATE_PRIVATE_THREADS" : "CREATE_PUBLIC_THREADS");
        body.applied_tags = undefined;
    }
    if (channel.guild_id) {
        await (0, util_2.assertGuildVerification)(channel.guild_id, req.user_id);
        (0, util_2.assertNoHarmfulLinks)(body.name);
        (0, util_2.assertNoHarmfulLinks)(body.message?.content);
        await (0, util_2.enforceQuarantine)({ user_id: req.user_id, federated: !!req.user?.federated_instance, bot: req.user_bot, system: req.user?.system, rights: req.rights }, { content: [body.name, body.message?.content].filter(Boolean).join("\n"), guild_id: channel.guild_id, channel_id: channel.id });
        await (0, util_2.checkSpam)({
            user_id: req.user_id,
            channel,
            content: [body.name, body.message?.content].filter(Boolean).join("\n"),
            message_id: util_3.Snowflake.generate(),
            permission: req.permission,
            rights: req.rights,
            bot: req.user_bot,
            system: req.user?.system,
            account: req.user,
        });
        await (0, util_2.checkAutomod)({
            guild_id: channel.guild_id,
            channel,
            user_id: req.user_id,
            content: body.name,
            permission: req.permission,
            title: true,
        });
        if (body.message?.content)
            await (0, util_2.checkAutomod)({
                guild_id: channel.guild_id,
                channel,
                user_id: req.user_id,
                content: body.message.content,
                permission: req.permission,
            });
    }
    const { thread, member } = await (0, util_2.createThread)({
        parent: channel,
        user_id: req.user_id,
        name: body.name,
        type,
        auto_archive_duration: body.auto_archive_duration,
        rate_limit_per_user: body.rate_limit_per_user,
        invitable: body.invitable,
        applied_tags: body.applied_tags,
        reason: req.headers["x-audit-log-reason"],
    });
    if (!channel.threadOnly() && type !== schemas_1.ChannelType.GUILD_PRIVATE_THREAD)
        await (0, util_2.sendMessage)({
            channel_id: channel.id,
            type: schemas_1.MessageType.THREAD_CREATED,
            content: thread.name,
            message_reference: {
                channel_id: thread.id,
                guild_id: thread.guild_id,
            },
            author_id: req.user_id,
        });
    if (!body.message)
        return res.status(201).json({ ...thread.toJSON(), member: member.toJSON() });
    const files = req.files ?? [];
    const attachments = await (0, util_3.uploadMessageFiles)(`/attachments/${thread.id}/${thread.id}`, files, body.message.attachments ?? []);
    const message = await (0, util_2.handleMessage)({
        ...body.message,
        allowed_mentions: body.message.allowed_mentions
            ? {
                ...body.message.allowed_mentions,
                parse: body.message.allowed_mentions.parse,
            }
            : undefined,
        id: thread.id,
        type: schemas_1.MessageType.DEFAULT,
        pinned: false,
        author_id: req.user_id,
        embeds: body.message.embeds || [],
        channel_id: thread.id,
        attachments,
        timestamp: new Date(),
    });
    const thumbnail = Number(schemas_1.AttachmentFlags.IS_THUMBNAIL);
    if (channel.type === schemas_1.ChannelType.GUILD_MEDIA && message.attachments?.length && message.attachments.every((attachment) => (attachment.flags ?? 0) & thumbnail))
        for (const attachment of message.attachments)
            attachment.flags = (attachment.flags ?? 0) & ~thumbnail;
    if (message.guild_id && !message.member) {
        message.member = await database_1.Member.findOneOrFail({
            where: { id: req.user_id, guild_id: message.guild_id },
            relations: { roles: true },
        });
    }
    if (message.member?.roles)
        // eslint-disable-next-line @typescript-eslint/ban-ts-comment
        // @ts-expect-error
        message.member.roles = message.member.roles.filter((x) => x.id != x.guild_id).map((x) => x.id);
    const authorship = (0, federationAuthorship_1.relayedAuthorship)(req);
    if (authorship)
        message.authorship = authorship;
    const read_state = (await database_1.ReadState.findOne({ where: { user_id: req.user_id, channel_id: thread.id } })) ?? database_1.ReadState.create({ user_id: req.user_id, channel_id: thread.id });
    read_state.last_message_id = message.id;
    read_state.mention_count = 0;
    await Promise.all([read_state.save(), message.save(), database_1.Member.advanceLastMessage(req.user_id, thread.guild_id, message.id)]);
    (0, util_1.scheduleSavedPoll)(message);
    await (0, util_3.emitEvent)({
        event: "MESSAGE_CREATE",
        channel_id: thread.id,
        data: message.toJSON(),
    });
    (0, util_2.postHandleMessage)(message).catch((e) => console.error("[Message] post-message handler failed", e));
    return res.status(201).json({ ...thread.toJSON(), member: member.toJSON(), message: message.toJSON() });
});
const joinedThreadIds = async (user_id) => new Set((await database_1.ThreadMember.find({ where: { user_id }, select: { id: true } })).map((m) => m.id));
router.get("/search", (0, middlewares_1.route)({
    permission: "VIEW_CHANNEL",
    responses: {
        200: {},
        403: {
            body: "APIErrorResponse",
        },
        422: {
            body: "APIErrorResponse",
        },
    },
}), async (req, res) => {
    const { name, tag, tag_setting, archived, sort_by, sort_order, limit, offset } = req.query;
    const { channel_id } = req.params;
    const tags = tag ? tag.split(",").filter(Boolean) : [];
    const take = Math.min(Math.max(Number(limit) || 25, 1), 25);
    const skip = Math.max(Number(offset) || 0, 0);
    if (sort_by && !["last_message_time", "archive_time", "relevance", "creation_time"].includes(sort_by))
        throw (0, util_3.FieldErrors)({
            sort_by: {
                message: "Value must be one of ('last_message_time', 'archive_time', 'relevance', 'creation_time').",
                code: "BASE_TYPE_CHOICES",
            },
        });
    if (!req.permission.has("READ_MESSAGE_HISTORY"))
        return res.json({
            threads: [],
            members: [],
            has_more: false,
            total_results: 0,
            first_messages: [],
            most_recent_messages: [],
        });
    const canManage = req.permission.has("MANAGE_THREADS");
    const where = {
        parent_id: channel_id,
        type: (0, typeorm_1.In)(util_2.THREAD_TYPES),
        ...(name ? { name: (0, typeorm_1.ILike)(`%${name.replace(/[\\%_]/g, (c) => `\\${c}`)}%`) } : {}),
        ...(tags.length ? { applied_tags: tag_setting === "match_all" ? (0, typeorm_1.ArrayContains)(tags) : (0, typeorm_1.ArrayOverlap)(tags) } : {}),
    };
    const joined = await joinedThreadIds(req.user_id);
    const threads = (await database_1.Channel.find({ where })).filter((t) => (archived === undefined || !!t.thread_metadata?.archived === (archived === "true")) && (!t.isPrivateThread() || canManage || joined.has(t.id)));
    const dir = sort_order === "asc" ? 1 : -1;
    const key = (t) => {
        switch (sort_by) {
            case "creation_time":
                return BigInt(t.id);
            case "archive_time":
                return BigInt(new Date(t.thread_metadata?.archive_timestamp ?? 0).getTime());
            default:
                return BigInt(t.last_message_id ?? t.id);
        }
    };
    threads.sort((a, b) => {
        const ka = key(a);
        const kb = key(b);
        return ka === kb ? 0 : (ka > kb ? 1 : -1) * dir;
    });
    const total_results = threads.length;
    const page = threads.slice(skip, skip + take);
    const extras = await (0, util_2.threadSearchExtras)(page, req.user_id);
    return res.json({
        threads: page.map((t) => ({ ...t.toJSON(), owner: extras.owners.get(t.owner_id) ?? null })),
        members: extras.members,
        first_messages: extras.first_messages,
        most_recent_messages: extras.most_recent_messages,
        total_results,
        has_more: skip + page.length < total_results,
    });
});
const listArchivedThreads = (kind) => async (req, res) => {
    const { channel_id } = req.params;
    const { before, limit } = req.query;
    const take = Math.min(Math.max(Number(limit) || 50, 2), 100);
    if (kind === "private")
        req.permission.hasThrow("MANAGE_THREADS");
    req.permission.hasThrow("READ_MESSAGE_HISTORY");
    const joined = await joinedThreadIds(req.user_id);
    const types = kind === "public" ? [schemas_1.ChannelType.GUILD_PUBLIC_THREAD, schemas_1.ChannelType.GUILD_NEWS_THREAD] : [schemas_1.ChannelType.GUILD_PRIVATE_THREAD];
    let threads = (await database_1.Channel.find({
        where: {
            parent_id: channel_id,
            type: (0, typeorm_1.In)(types),
            ...(kind === "joined" && before ? { id: (0, typeorm_1.LessThan)(before) } : {}),
        },
    })).filter((t) => !!t.thread_metadata?.archived && (kind !== "joined" || joined.has(t.id)));
    if (kind === "joined")
        threads.sort((a, b) => (BigInt(b.id) > BigInt(a.id) ? 1 : -1));
    else {
        const beforeTime = before ? new Date(before).getTime() : Infinity;
        threads = threads
            .filter((t) => new Date(t.thread_metadata.archive_timestamp).getTime() < beforeTime)
            .sort((a, b) => new Date(b.thread_metadata.archive_timestamp).getTime() - new Date(a.thread_metadata.archive_timestamp).getTime());
    }
    const page = threads.slice(0, take);
    const members = await database_1.ThreadMember.find({
        where: { user_id: req.user_id, id: (0, typeorm_1.In)(page.map((t) => t.id)) },
    });
    return res.json({
        threads: page.map((t) => t.toJSON()),
        members: members.map((m) => m.toJSON()),
        has_more: threads.length > take,
    });
};
exports.listArchivedThreads = listArchivedThreads;
router.get("/archived/public", (0, middlewares_1.route)({ permission: "VIEW_CHANNEL", responses: { 200: {}, 403: {} } }), (0, exports.listArchivedThreads)("public"));
router.get("/archived/private", (0, middlewares_1.route)({ permission: "VIEW_CHANNEL", responses: { 200: {}, 403: {} } }), (0, exports.listArchivedThreads)("private"));
router.get("/active", (0, middlewares_1.route)({ permission: "VIEW_CHANNEL", responses: { 200: {}, 403: {} } }), async (req, res) => {
    const { channel_id } = req.params;
    const canManage = req.permission.has("MANAGE_THREADS");
    const joined = await joinedThreadIds(req.user_id);
    const threads = (await database_1.Channel.find({ where: { parent_id: channel_id, type: (0, typeorm_1.In)(util_2.THREAD_TYPES) } })).filter((t) => !t.thread_metadata?.archived && (!t.isPrivateThread() || canManage || joined.has(t.id)));
    const members = await database_1.ThreadMember.find({
        where: { user_id: req.user_id, id: (0, typeorm_1.In)(threads.map((t) => t.id)) },
    });
    return res.json({
        threads: threads.map((t) => t.toJSON()),
        members: members.map((m) => m.toJSON()),
        has_more: false,
    });
});
exports.default = router;
//# sourceMappingURL=threads.js.map