"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const util_2 = require("@spacebar/api/util");
const schemas_1 = require("@spacebar/schemas");
const typeorm_1 = require("typeorm");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({
    responses: {
        201: {
            body: "APIChannelArray",
        },
    },
}), async (req, res) => {
    const { guild_id } = req.params;
    await (0, util_1.getPermission)(req.user_id, guild_id);
    const [channels, guild] = await Promise.all([
        database_1.Channel.find({
            where: {
                guild_id,
                type: (0, typeorm_1.Not)((0, typeorm_1.In)([schemas_1.ChannelType.GUILD_NEWS_THREAD, schemas_1.ChannelType.GUILD_PUBLIC_THREAD, schemas_1.ChannelType.GUILD_PRIVATE_THREAD])),
            },
            relations: { available_tags: true },
        }),
        database_1.Guild.findOneOrFail({
            where: { id: guild_id },
            select: { channel_ordering: true, id: true },
        }),
    ]);
    for (const channel of channels)
        channel.position = guild.channel_ordering.indexOf(channel.id);
    channels.sort((a, b) => a.position - b.position);
    res.json(channels);
});
router.post("/", (0, middlewares_1.route)({
    requestBody: "GuildChannelCreateSchema",
    permission: "MANAGE_CHANNELS",
    responses: {
        201: {
            body: "Channel",
        },
        400: {
            body: "APIErrorResponse",
        },
        403: {
            body: "APIErrorResponse",
        },
    },
}), async (req, res) => {
    // creates a new guild channel https://discord.com/developers/docs/resources/guild#create-guild-channel
    const { guild_id } = req.params;
    const body = req.body;
    const { maxName } = util_1.Config.get().limits.channel;
    if (body.name !== undefined && (body.name.length < 1 || body.name.length > maxName))
        throw (0, util_1.FieldErrors)({
            name: {
                code: "BASE_TYPE_BAD_LENGTH",
                message: `Must be between 1 and ${maxName} in length.`,
            },
        });
    await (0, util_2.enforceNameAutomod)({ user_id: req.user_id, name: body.name, field: "name", source: "channel_name", guild_id });
    if (body.type === schemas_1.ChannelType.GUILD_NEWS || body.type === schemas_1.ChannelType.GUILD_STAGE_VOICE) {
        const { features } = await database_1.Guild.findOneOrFail({
            where: { id: guild_id },
            select: { id: true, features: true },
        });
        const allowed = body.type === schemas_1.ChannelType.GUILD_NEWS ? features.includes("NEWS") : features.includes("COMMUNITY");
        if (!allowed) {
            const types = [schemas_1.ChannelType.GUILD_TEXT, schemas_1.ChannelType.GUILD_VOICE, schemas_1.ChannelType.GUILD_CATEGORY];
            if (features.includes("NEWS"))
                types.push(schemas_1.ChannelType.GUILD_NEWS);
            if (features.includes("COMMUNITY"))
                types.push(schemas_1.ChannelType.GUILD_STAGE_VOICE);
            types.push(schemas_1.ChannelType.GUILD_FORUM, schemas_1.ChannelType.GUILD_MEDIA);
            throw (0, util_1.FieldErrors)({
                type: {
                    code: "BASE_TYPE_CHOICES",
                    message: `Value must be one of {${types.join(", ")}}.`,
                },
            });
        }
    }
    if (body.permission_overwrites)
        (0, util_2.assertOverwriteChanges)(req.permission, [], body.permission_overwrites, false);
    const { available_tags, ...fields } = body;
    if (available_tags && available_tags.length > 20)
        throw (0, util_1.FieldErrors)({
            available_tags: { code: "BASE_TYPE_MAX_LENGTH", message: "Must be 20 or fewer in length." },
        });
    const channel = await database_1.Channel.createChannel({ ...fields, type: body.type ?? schemas_1.ChannelType.GUILD_TEXT, guild_id }, req.user_id, { skipEventEmit: true });
    if (available_tags?.length && channel.isForum()) {
        channel.available_tags = [];
        for (const [position, input] of available_tags.entries())
            channel.available_tags.push(await database_1.Tag.create({
                channel_id: channel.id,
                position,
                name: input.name.slice(0, 20),
                moderated: !!input.moderated,
                emoji_id: input.emoji_id ?? undefined,
                emoji_name: input.emoji_id ? undefined : (input.emoji_name ?? undefined),
            }).save());
    }
    await (0, util_1.emitEvent)({
        event: "CHANNEL_CREATE",
        data: channel.toJSON(),
        guild_id,
    });
    channel.position = await database_1.Channel.calculatePosition(channel.id, guild_id, channel.guild);
    await database_1.AuditLog.log({
        guild_id,
        user_id: req.user_id,
        action_type: schemas_1.AuditLogEvents.CHANNEL_CREATE,
        target_id: channel.id,
        changes: database_1.AuditLog.diff({}, channel, database_1.AuditLog.channelKeys),
        reason: req.headers["x-audit-log-reason"],
    });
    res.status(201).json(channel);
});
router.patch("/", (0, middlewares_1.route)({
    requestBody: "ChannelReorderSchema",
    permission: "MANAGE_CHANNELS",
    responses: {
        204: {},
        400: {
            body: "APIErrorResponse",
        },
        403: {
            body: "APIErrorResponse",
        },
    },
}), async (req, res) => {
    const { guild_id } = req.params;
    const body = req.body;
    const [guild, channels] = await Promise.all([
        database_1.Guild.findOneOrFail({
            where: { id: guild_id },
            select: { channel_ordering: true, id: true },
        }),
        database_1.Channel.find({ where: { guild_id, type: (0, typeorm_1.Not)((0, typeorm_1.In)(util_2.THREAD_TYPES)) } }),
    ]);
    const byId = new Map(channels.map((c) => [c.id, c]));
    const ordering = guild.channel_ordering.filter((id) => byId.has(id));
    for (const c of channels)
        if (!ordering.includes(c.id))
            ordering.push(c.id);
    const index = new Map(ordering.map((id, i) => [id, i]));
    const changedParent = new Set();
    const wanted = new Map();
    for (const opt of body) {
        const channel = byId.get(opt.id);
        if (!channel)
            throw util_1.DiscordApiErrors.UNKNOWN_CHANNEL;
        if (opt.position !== undefined && opt.position !== null)
            wanted.set(opt.id, Number(opt.position));
        if (opt.parent_id !== undefined && (opt.parent_id ?? null) !== (channel.parent_id ?? null)) {
            const parent = opt.parent_id ? byId.get(opt.parent_id) : null;
            if (opt.parent_id && parent?.type !== schemas_1.ChannelType.GUILD_CATEGORY)
                throw util_1.DiscordApiErrors.UNKNOWN_CHANNEL;
            if (channel.type === schemas_1.ChannelType.GUILD_CATEGORY && parent)
                throw util_1.DiscordApiErrors.CANNOT_EXECUTE_ON_THIS_CHANNEL_TYPE;
            if (opt.lock_permissions && parent)
                (0, util_2.assertOverwriteChanges)(req.permission, channel.permission_overwrites, parent.permission_overwrites ?? [], true);
            channel.parent_id = parent?.id ?? null;
            if (opt.lock_permissions && parent)
                channel.permission_overwrites = parent.permission_overwrites;
            changedParent.add(channel.id);
            await database_1.Channel.update({ id: channel.id }, {
                parent_id: channel.parent_id,
                ...(opt.lock_permissions && parent ? { permission_overwrites: parent.permission_overwrites } : {}),
            });
        }
    }
    const newOrdering = [...ordering].sort((a, b) => {
        const pa = wanted.get(a) ?? index.get(a);
        const pb = wanted.get(b) ?? index.get(b);
        if (pa !== pb)
            return pa - pb;
        const wa = wanted.has(a) ? 0 : 1;
        const wb = wanted.has(b) ? 0 : 1;
        return wa !== wb ? wa - wb : index.get(a) - index.get(b);
    });
    await database_1.Guild.update({ id: guild_id }, { channel_ordering: newOrdering });
    await Promise.all(newOrdering.map(async (id, position) => {
        if (index.get(id) === position && !changedParent.has(id))
            return;
        const channel = byId.get(id);
        channel.position = position;
        await (0, util_1.emitEvent)({
            event: "CHANNEL_UPDATE",
            data: channel.toJSON(),
            channel_id: channel.id,
            guild_id,
        });
    }));
    return res.sendStatus(204);
});
exports.default = router;
//# sourceMappingURL=channels.js.map