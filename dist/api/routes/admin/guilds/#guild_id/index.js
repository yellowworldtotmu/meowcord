"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const HTTPError_1 = require("lambert-server/HTTPError");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const util_2 = require("@spacebar/api/util");
const Discovery_1 = require("@spacebar/api/util/handlers/Discovery");
const federatedAdmin_1 = require("@spacebar/api/util/utility/federatedAdmin");
const index_1 = require("../index");
const router = (0, express_1.Router)({ mergeParams: true });
const describeGuild = async (guild_id) => {
    const guild = await database_1.Guild.findOneOrFail({
        where: { id: guild_id },
        select: {
            id: true,
            name: true,
            icon: true,
            banner: true,
            description: true,
            owner_id: true,
            features: true,
            verification_level: true,
            nsfw: true,
            premium_tier: true,
            profile: true,
            splash: true,
            discovery_splash: true,
            explicit_content_filter: true,
            default_message_notifications: true,
            preferred_locale: true,
            afk_timeout: true,
            federated_instance: true,
        },
    });
    const [memberCount, channelCount, owner] = await Promise.all([
        database_1.Member.count({ where: { guild_id } }),
        database_1.Channel.count({ where: { guild_id } }),
        guild.owner_id
            ? database_1.User.findOne({
                where: { id: guild.owner_id },
                select: {
                    id: true,
                    username: true,
                    discriminator: true,
                    global_name: true,
                    avatar: true,
                },
            })
            : null,
    ]);
    return {
        id: guild.id,
        name: guild.name,
        icon: guild.icon ?? null,
        banner: guild.banner ?? null,
        description: guild.description ?? null,
        features: guild.features,
        verification_level: guild.verification_level ?? 0,
        nsfw: guild.nsfw,
        premium_tier: guild.premium_tier ?? 0,
        splash: guild.splash ?? null,
        discovery_splash: guild.discovery_splash ?? null,
        explicit_content_filter: guild.explicit_content_filter ?? null,
        default_message_notifications: guild.default_message_notifications ?? null,
        preferred_locale: guild.preferred_locale ?? null,
        afk_timeout: guild.afk_timeout ?? null,
        federated_instance: guild.federated_instance ?? null,
        canonical: guild.federated_instance
            ? ((await database_1.FederatedObject.findOne({ where: { local_id: guild.id }, select: { local_id: true, canonical: true } }))?.canonical ?? null)
            : null,
        member_count: memberCount,
        channel_count: channelCount,
        tag: guild.profile?.tag
            ? {
                tag: guild.profile.tag,
                badge: guild.profile.badge ?? 0,
                badge_color_primary: guild.profile.badge_color_primary || null,
                badge_color_secondary: guild.profile.badge_color_secondary || null,
                badge_hash: guild.profile.badge_hash ?? null,
            }
            : null,
        owner: guild.owner_id ? (0, index_1.pickOwner)(owner, guild.owner_id) : null,
    };
};
router.get("/", (0, middlewares_1.route)({
    right: "MANAGE_GUILDS",
    spacebarOnly: true,
    description: "Get a server with its owner and member/channel counts",
}), async (req, res) => {
    res.json(await describeGuild(req.params.guild_id));
});
router.patch("/", (0, middlewares_1.route)({
    right: "MANAGE_GUILDS",
    spacebarOnly: true,
    requestBody: "AdminGuildUpdateSchema",
    description: "Edit a server's name, description, feature flags or owner",
}), async (req, res) => {
    const body = req.body;
    const guild_id = req.params.guild_id;
    const guild = await database_1.Guild.findOneOrFail({ where: { id: guild_id } });
    (0, federatedAdmin_1.assertMirrorGuildEditable)(guild);
    if (body.owner_id !== undefined && body.owner_id !== guild.owner_id) {
        if (!(await database_1.Member.findOne({ where: { id: body.owner_id, guild_id }, select: { id: true } })))
            throw new HTTPError_1.HTTPError("The new owner must be a member of the server", 400);
        guild.owner_id = body.owner_id;
    }
    if (body.name !== undefined) {
        if (body.name.trim().length < 2)
            throw new HTTPError_1.HTTPError("Server name must contain at least two characters", 400);
        guild.name = body.name.trim();
    }
    for (const field of [
        "verification_level",
        "explicit_content_filter",
        "default_message_notifications",
        "premium_tier",
        "nsfw",
        "preferred_locale",
        "afk_timeout",
    ]) {
        if (body[field] !== undefined)
            Object.assign(guild, { [field]: body[field] });
    }
    for (const [field, folder] of [
        ["icon", "icons"],
        ["banner", "banners"],
        ["splash", "splashes"],
        ["discovery_splash", "discovery-splashes"],
    ]) {
        if (body[field] !== undefined)
            Object.assign(guild, {
                [field]: body[field] ? await (0, util_1.handleFile)(`/${folder}/${guild_id}`, body[field]) : null,
            });
    }
    if (body.description !== undefined)
        guild.description = body.description?.trim() || undefined;
    if (body.features !== undefined)
        guild.features = [...new Set(body.features.map((f) => f.trim().toUpperCase()).filter(Boolean))];
    // setting a tag without picking a badge yet gives it the first badge, like the client does
    const addingTag = body.tag && !guild.profile?.tag && body.badge === undefined && guild.profile?.badge == null;
    const tagChanged = (0, util_2.applyGuildTag)(guild, {
        tag: body.tag === undefined ? undefined : body.tag?.trim() || null,
        badge: addingTag ? 0 : body.badge,
        badge_color_primary: body.badge_color_primary,
        badge_color_secondary: body.badge_color_secondary,
    }, { unrestricted: true });
    await guild.save();
    (0, Discovery_1.reindexDiscoverySoon)(guild_id);
    if (tagChanged)
        await (0, util_2.syncTagAdopters)(guild);
    await database_1.Guild.emitUpdate(guild_id);
    res.json(await describeGuild(guild_id));
});
router.delete("/", (0, middlewares_1.route)({
    right: "MANAGE_GUILDS",
    spacebarOnly: true,
    description: "Delete a server regardless of ownership",
    responses: { 204: {} },
}), async (req, res) => {
    const guild_id = req.params.guild_id;
    await database_1.Guild.findOneOrFail({ where: { id: guild_id }, select: { id: true } });
    await Promise.all([
        database_1.Guild.delete({ id: guild_id }), // cascades to all guild related data
        (0, util_1.dropGuildTags)(guild_id),
        (0, util_1.emitEvent)({
            event: "GUILD_DELETE",
            data: { id: guild_id },
            guild_id,
        }),
    ]);
    void (0, util_2.purgeDeletedChannels)();
    // new users would otherwise be auto-joined into a server that no longer exists
    const autoJoin = util_1.Config.get().guild.autoJoin;
    if (autoJoin.guilds?.includes(guild_id)) {
        // assigned rather than merged: Config.set merges arrays index by index, so it can't shrink one
        autoJoin.guilds = autoJoin.guilds.filter((id) => id !== guild_id);
        await util_1.Config.set({ guild: { autoJoin } });
    }
    console.log(`[Admin] User ${req.user_id} deleted guild ${guild_id}`);
    res.sendStatus(204);
});
exports.default = router;
//# sourceMappingURL=index.js.map