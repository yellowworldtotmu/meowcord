"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const util_1 = require("@spacebar/api/util");
const typeorm_1 = require("typeorm");
const database_1 = require("@spacebar/database");
const schemas_1 = require("@spacebar/schemas");
const util_2 = require("@spacebar/util");
const HTTPError_1 = require("lambert-server/HTTPError");
const federatedAdmin_1 = require("@spacebar/api/util/utility/federatedAdmin");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({
    right: "MANAGE_GUILDS",
    spacebarOnly: true,
    description: "List a server's channels for instance management",
}), async (req, res) => {
    const guild_id = req.params.guild_id;
    const guild = await database_1.Guild.findOneOrFail({
        where: { id: guild_id },
        select: { id: true, channel_ordering: true },
    });
    const channels = await database_1.Channel.find({
        where: { guild_id, type: (0, typeorm_1.Not)((0, typeorm_1.In)(util_1.THREAD_TYPES)) },
        select: {
            id: true,
            name: true,
            topic: true,
            type: true,
            parent_id: true,
            nsfw: true,
            rate_limit_per_user: true,
        },
        take: 1000,
        order: { id: "ASC" },
    });
    const positions = new Map(guild.channel_ordering.map((id, index) => [id, index]));
    channels.sort((a, b) => (positions.get(a.id) ?? 100000) - (positions.get(b.id) ?? 100000));
    res.json({
        channels: channels.map((channel) => ({
            id: channel.id,
            name: channel.name,
            topic: channel.topic ?? null,
            type: channel.type,
            parent_id: channel.parent_id,
            nsfw: channel.nsfw,
            rate_limit_per_user: channel.rate_limit_per_user ?? 0,
        })),
        truncated: channels.length === 1000,
    });
});
router.post("/", (0, middlewares_1.route)({
    right: "MANAGE_GUILDS",
    spacebarOnly: true,
    requestBody: "AdminChannelCreateSchema",
    description: "Create a channel in any server",
    responses: { 201: { body: "Channel" } },
}), async (req, res) => {
    const guild_id = req.params.guild_id;
    (0, federatedAdmin_1.assertMirrorGuildEditable)(await database_1.Guild.findOne({ where: { id: guild_id }, select: { id: true, federated_instance: true } }));
    const body = req.body;
    const name = body.name.trim();
    const type = body.type ?? schemas_1.ChannelType.GUILD_TEXT;
    const { maxName, maxTopic } = util_2.Config.get().limits.channel;
    if (!name || name.length > maxName)
        throw new HTTPError_1.HTTPError(`Enter a channel name between 1 and ${maxName} characters`, 400);
    if (body.topic && body.topic.length > maxTopic)
        throw new HTTPError_1.HTTPError(`Topic cannot exceed ${maxTopic} characters`, 400);
    const voice = type === schemas_1.ChannelType.GUILD_VOICE || type === schemas_1.ChannelType.GUILD_STAGE_VOICE;
    if (!voice && (body.bitrate !== undefined || body.user_limit !== undefined))
        throw new HTTPError_1.HTTPError("Voice settings require a voice channel", 400);
    if (type === schemas_1.ChannelType.GUILD_CATEGORY && body.parent_id)
        throw new HTTPError_1.HTTPError("A category cannot have a parent", 400);
    const channel = await database_1.Guild.getRepository().manager.transaction(async (manager) => {
        const guild = await manager.findOneOrFail(database_1.Guild, {
            where: { id: guild_id },
            lock: { mode: "pessimistic_write" },
        });
        if (type === schemas_1.ChannelType.GUILD_NEWS && !guild.features.includes("NEWS"))
            throw new HTTPError_1.HTTPError("Enable the server's NEWS feature to create announcement channels", 400);
        if (type === schemas_1.ChannelType.GUILD_STAGE_VOICE && !guild.features.includes("COMMUNITY"))
            throw new HTTPError_1.HTTPError("Enable Community to create stage channels", 400);
        const { maxChannels, maxChannelsInCategory } = util_2.Config.get().limits.guild;
        if ((await manager.count(database_1.Channel, { where: { guild_id, type: (0, typeorm_1.Not)((0, typeorm_1.In)(util_1.THREAD_TYPES)) } })) >= maxChannels)
            throw util_2.DiscordApiErrors.MAXIMUM_CHANNELS.withParams(maxChannels);
        if (body.parent_id) {
            const parent = await manager.findOne(database_1.Channel, {
                where: { id: body.parent_id, guild_id, type: schemas_1.ChannelType.GUILD_CATEGORY },
            });
            if (!parent)
                throw new HTTPError_1.HTTPError("Select a category in this server", 400);
            if ((await manager.count(database_1.Channel, {
                where: { guild_id, parent_id: body.parent_id, type: (0, typeorm_1.Not)((0, typeorm_1.In)(util_1.THREAD_TYPES)) },
            })) >= maxChannelsInCategory)
                throw new HTTPError_1.HTTPError(`This category has reached its ${maxChannelsInCategory} channel limit`, 400);
        }
        return database_1.Channel.createChannel({ ...body, name, type, guild_id }, req.user_id, {
            skipPermissionCheck: true,
            skipEventEmit: true,
            manager,
        });
    });
    await database_1.AuditLog.log({
        guild_id,
        user_id: req.user_id,
        action_type: schemas_1.AuditLogEvents.CHANNEL_CREATE,
        target_id: channel.id,
        changes: database_1.AuditLog.diff({}, channel, database_1.AuditLog.channelKeys),
        reason: req.headers["x-audit-log-reason"],
    });
    await (0, util_2.emitEvent)({
        event: "CHANNEL_CREATE",
        guild_id,
        data: channel.toJSON(),
    });
    res.status(201).json(channel.toJSON());
});
exports.default = router;
//# sourceMappingURL=index.js.map