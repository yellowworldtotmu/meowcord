"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const typeorm_1 = require("typeorm");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const schemas_1 = require("@spacebar/schemas");
const util_2 = require("@spacebar/api/util");
const Discovery_1 = require("@spacebar/api/util/handlers/Discovery");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({
    responses: {
        "200": {
            body: "APIGuildWithJoinedAt",
        },
        403: {
            body: "APIErrorResponse",
        },
        404: {
            body: "APIErrorResponse",
        },
    },
}), async (req, res) => {
    const { guild_id } = req.params;
    const [guild, member] = await Promise.all([database_1.Guild.findOneOrFail({ where: { id: guild_id } }), database_1.Member.findOne({ where: { guild_id: guild_id, id: req.user_id } })]);
    if (!member)
        throw new util_1.ApiError("Missing Access", 50001, 403);
    return res.send({
        ...guild.toJSON(),
        joined_at: member?.joined_at,
    });
});
router.patch("/", (0, middlewares_1.route)({
    requestBody: "GuildUpdateSchema",
    permission: "MANAGE_GUILD",
    responses: {
        200: {
            body: "GuildCreateResponse",
        },
        401: {
            body: "APIErrorResponse",
        },
        403: {
            body: "APIErrorResponse",
        },
        404: {
            body: "APIErrorResponse",
        },
    },
}), async (req, res) => {
    const body = req.body;
    const { guild_id } = req.params;
    const rights = await (0, util_1.getRights)(req.user_id);
    const permission = await (0, util_1.getPermission)(req.user_id, guild_id);
    if (!rights.has("MANAGE_GUILDS") && !permission.has("MANAGE_GUILD"))
        throw util_1.DiscordApiErrors.MISSING_PERMISSIONS.withParams("MANAGE_GUILDS");
    if (!permission.has("MANAGE_GUILD"))
        await (0, util_2.noteRightsBypass)(req, "MANAGE_GUILDS");
    if (body.name !== undefined)
        await (0, util_2.enforceNameAutomod)({ user_id: req.user_id, name: body.name, field: "name", source: "guild_name", guild_id });
    const guild = await database_1.Guild.findOneOrFail({
        where: { id: guild_id },
        relations: { emojis: true, roles: true, stickers: true },
    });
    if (body.owner_id !== undefined) {
        if (guild.owner_id !== req.user_id)
            throw util_1.DiscordApiErrors.MISSING_PERMISSIONS;
        const member = await database_1.Member.findOne({
            where: { guild_id, id: body.owner_id },
            relations: { user: true },
        });
        if (!member)
            throw util_1.DiscordApiErrors.UNKNOWN_MEMBER;
        if (member.user.bot)
            throw (0, util_1.FieldErrors)({
                owner_id: { code: "BASE_TYPE_INVALID", message: "Cannot transfer ownership to a bot." },
            });
    }
    // trying to `select` this fails
    guild.channel_ordering = (await database_1.Guild.findOneOrFail({
        where: { id: guild_id },
        select: { channel_ordering: true },
    })).channel_ordering;
    const auditKeys = [
        "name",
        "description",
        "icon",
        "splash",
        "discovery_splash",
        "banner",
        "owner_id",
        "region",
        "preferred_locale",
        "afk_channel_id",
        "afk_timeout",
        "rules_channel_id",
        "public_updates_channel_id",
        "safety_alerts_channel_id",
        "mfa_level",
        "verification_level",
        "explicit_content_filter",
        "default_message_notifications",
        "system_channel_id",
        "system_channel_flags",
        "premium_progress_bar_enabled",
        "widget_enabled",
        "widget_channel_id",
        "nsfw_level",
    ];
    const auditBefore = Object.fromEntries(auditKeys.map((key) => [key, guild[key]]));
    // TODO: guild update check image
    if (body.icon && body.icon != guild.icon)
        body.icon = await (0, util_1.handleFile)(`/icons/${guild_id}`, body.icon);
    if (body.banner && body.banner !== guild.banner)
        body.banner = await (0, util_1.handleFile)(`/banners/${guild_id}`, body.banner);
    if (body.splash && body.splash !== guild.splash)
        body.splash = await (0, util_1.handleFile)(`/splashes/${guild_id}`, body.splash);
    if (body.discovery_splash && body.discovery_splash !== guild.discovery_splash)
        body.discovery_splash = await (0, util_1.handleFile)(`/discovery-splashes/${guild_id}`, body.discovery_splash);
    const wasApply = (0, util_2.isApplyGuild)(guild.features);
    if (body.features) {
        const MUTABLE_FEATURES = [
            "COMMUNITY",
            "INVITES_DISABLED",
            "DISCOVERABLE",
            "RAID_ALERTS_DISABLED",
            "NON_COMMUNITY_RAID_ALERTS",
            "MEMBER_VERIFICATION_GATE_ENABLED",
            "MEMBER_VERIFICATION_MANUAL_APPROVAL",
            "PREVIEW_ENABLED",
            "NEWS",
            "WELCOME_SCREEN_ENABLED",
            "GUILD_ONBOARDING",
            "GUILD_ONBOARDING_EVER_ENABLED",
            "GUILD_ONBOARDING_HAS_PROMPTS",
            "GUILD_SERVER_GUIDE",
            "ACTIVITY_FEED_DISABLED_BY_USER",
            "ACTIVITY_FEED_ENABLED_BY_USER",
            "SUMMARIES_ENABLED_BY_USER",
            "SUMMARIES_DISABLED_BY_USER",
            "ENABLED_MODERATION_EXPERIENCE_FOR_NON_COMMUNITY",
            "PRUNE_REQUIRES_ADMIN",
            "GUILD_TAGS_DISABLED",
        ];
        const requested = body.features;
        guild.features = [...guild.features.filter((x) => !MUTABLE_FEATURES.includes(x)), ...requested.filter((x) => MUTABLE_FEATURES.includes(x))];
        if (guild.features.includes("COMMUNITY") && !guild.features.includes("NEWS"))
            guild.features.push("NEWS");
        delete body.features;
    }
    for (const key of ["afk_channel_id", "system_channel_id", "rules_channel_id", "public_updates_channel_id", "safety_alerts_channel_id"]) {
        const value = body[key];
        if (value == null || value === "1")
            continue;
        if (!/^\d{1,20}$/.test(value))
            throw (0, util_1.FieldErrors)({
                [key]: { code: "NUMBER_TYPE_COERCE", message: `Value "${value}" is not snowflake.` },
            });
    }
    const referencedChannels = [...new Set([body.afk_channel_id, body.system_channel_id, body.safety_alerts_channel_id].filter((id) => !!id))];
    if (referencedChannels.length && (await database_1.Channel.count({ where: { guild_id, id: (0, typeorm_1.In)(referencedChannels) } })) !== referencedChannels.length)
        throw util_1.DiscordApiErrors.UNKNOWN_CHANNEL;
    guild.assign(body);
    if (body.public_updates_channel_id == "1") {
        // create an updates channel for them
        const channel = await database_1.Channel.createChannel({
            name: "moderator-only",
            guild_id: guild.id,
            position: 0,
            type: 0,
            permission_overwrites: [
                // remove SEND_MESSAGES from @everyone
                {
                    id: guild.id,
                    allow: "0",
                    deny: util_1.Permissions.FLAGS.VIEW_CHANNEL.toString(),
                    type: 0,
                },
            ],
        }, undefined, { skipPermissionCheck: true });
        await database_1.Guild.insertChannelInOrder(guild.id, channel.id, 0, guild);
        guild.public_updates_channel_id = channel.id;
    }
    else if (body.public_updates_channel_id != undefined) {
        // ensure channel exists in this guild
        await database_1.Channel.findOneOrFail({
            where: { guild_id, id: body.public_updates_channel_id },
            select: { id: true },
        });
    }
    if (body.rules_channel_id == "1") {
        // create a rules for them
        const channel = await database_1.Channel.createChannel({
            name: "rules",
            guild_id: guild.id,
            position: 0,
            type: 0,
            permission_overwrites: [
                // remove SEND_MESSAGES from @everyone
                {
                    id: guild.id,
                    allow: "0",
                    deny: util_1.Permissions.FLAGS.SEND_MESSAGES.toString(),
                    type: 0,
                },
            ],
        }, undefined, { skipPermissionCheck: true });
        await database_1.Guild.insertChannelInOrder(guild.id, channel.id, 0, guild);
        guild.rules_channel_id = channel.id;
    }
    else if (body.rules_channel_id != undefined) {
        // ensure channel exists in this guild
        await database_1.Channel.findOneOrFail({
            where: { guild_id, id: body.rules_channel_id },
            select: { id: true },
        });
    }
    await database_1.Guild.getRepository().manager.transaction(async (manager) => {
        const current = await manager.findOneOrFail(database_1.Guild, {
            where: { id: guild_id },
            select: { id: true, owner_id: true },
            lock: { mode: "pessimistic_write" },
        });
        if (body.owner_id !== undefined && current.owner_id !== req.user_id)
            throw util_1.DiscordApiErrors.MISSING_PERMISSIONS;
        if (body.owner_id !== undefined) {
            const member = await manager.findOne(database_1.Member, {
                where: { guild_id, id: body.owner_id },
                select: { id: true },
                lock: { mode: "pessimistic_read" },
            });
            if (!member)
                throw util_1.DiscordApiErrors.UNKNOWN_MEMBER;
        }
        // A concurrent settings edit must not restore the previous owner.
        guild.owner_id = body.owner_id ?? current.owner_id;
        auditBefore.owner_id = current.owner_id;
        await manager.save(guild);
    });
    (0, Discovery_1.reindexDiscoverySoon)(guild_id);
    const changes = database_1.AuditLog.diff(auditBefore, guild, auditKeys);
    if (changes.length)
        await database_1.AuditLog.log({
            guild_id,
            user_id: req.user_id,
            action_type: schemas_1.AuditLogEvents.GUILD_UPDATE,
            target_id: guild_id,
            changes,
            reason: req.headers["x-audit-log-reason"],
        });
    const data = guild.toJSON();
    // TODO: guild hashes
    // TODO: fix vanity_url_code, template_id
    // delete data.vanity_url_code;
    delete data.template_id;
    await (0, util_1.emitEvent)({
        event: "GUILD_UPDATE",
        data: {
            ...data,
            afk_channel_id: data.afk_channel_id ?? undefined,
            public_updates_channel_id: data.public_updates_channel_id ?? undefined,
            rules_channel_id: data.rules_channel_id ?? undefined,
            system_channel_id: data.system_channel_id ?? undefined,
        },
        guild_id,
    });
    if (wasApply && !(0, util_2.isApplyGuild)(guild.features))
        await (0, util_2.bulkActionJoinRequests)(guild_id, req.user_id, "APPROVED");
    return res.json(data);
});
exports.default = router;
//# sourceMappingURL=index.js.map