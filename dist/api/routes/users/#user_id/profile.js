"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const typeorm_1 = require("typeorm");
const middlewares_1 = require("@spacebar/api/middlewares");
const util_1 = require("@spacebar/api/util");
const database_1 = require("@spacebar/database");
const util_2 = require("@spacebar/util");
const schemas_1 = require("@spacebar/schemas");
const prideBadges_1 = require("@spacebar/api/util/utility/prideBadges");
const profile_1 = require("@spacebar/api/util/utility/profile");
const badgeSettings_1 = require("@spacebar/api/util/utility/badgeSettings");
const Application_1 = require("@spacebar/api/util/handlers/Application");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({ responses: { 200: { body: "UserProfileResponse" } } }), async (req, res) => {
    if (req.params.user_id === "@me")
        req.params.user_id = req.user_id;
    const { with_mutual_guilds, with_mutual_friends, with_mutual_friends_count } = req.query;
    const guild_id = req.query.guild_id;
    if (guild_id !== undefined) {
        if (typeof guild_id !== "string" || !/^\d{1,20}$/.test(guild_id))
            throw (0, util_2.FieldErrors)({
                guild_id: {
                    code: "BASE_TYPE_BAD_FORMAT",
                    message: "Guild ID must be a snowflake",
                },
            });
        await database_1.Member.IsInGuildOrFail(req.user_id, guild_id);
    }
    const { user_id } = req.params;
    const user = await database_1.User.createQueryBuilder("user")
        .leftJoin("user.connected_accounts", "connected_accounts")
        .addSelect([
        "connected_accounts.id",
        "connected_accounts.type",
        "connected_accounts.name",
        "connected_accounts.verified",
        "connected_accounts.metadata_",
        "connected_accounts.metadata_visibility",
        "connected_accounts.visibility",
    ])
        .addSelect("user.pride_badges")
        .addSelect("user.account_preferences")
        .leftJoinAndSelect("user.avatar_decoration", "avatar_decoration")
        .where("user.id = :user_id", { user_id })
        .getOneOrFail();
    const memberships = await database_1.Member.find({
        where: { id: user_id },
        select: { guild_id: true, nick: true },
    });
    let mutual_guilds;
    if (with_mutual_guilds === "true") {
        mutual_guilds = [];
        if (user_id !== req.user_id) {
            const own = new Set((await database_1.Member.find({ where: { id: req.user_id }, select: { guild_id: true } })).map((x) => x.guild_id));
            mutual_guilds = memberships.filter((x) => own.has(x.guild_id)).map((x) => ({ id: x.guild_id, nick: x.nick ?? null }));
        }
    }
    let mutual_friends;
    let mutual_friends_count;
    if (with_mutual_friends === "true" || with_mutual_friends_count === "true") {
        let mutualIds = [];
        if (user_id !== req.user_id) {
            const [mine, theirs] = await Promise.all([req.user_id, user_id].map((from_id) => database_1.Relationship.find({
                where: { from_id, type: schemas_1.RelationshipType.FRIEND },
                select: { to_id: true },
            })));
            const theirIds = new Set(theirs.map((x) => x.to_id));
            mutualIds = mine.map((x) => x.to_id).filter((x) => theirIds.has(x));
        }
        mutual_friends_count = mutualIds.length;
        if (with_mutual_friends === "true")
            mutual_friends = mutualIds.length
                ? (await database_1.User.find({
                    where: { id: (0, typeorm_1.In)(mutualIds) },
                    select: Object.fromEntries(schemas_1.PublicUserProjection.map((i) => [i, true])),
                })).map((u) => u.toPartialUser())
                : [];
    }
    const guild_member = guild_id
        ? await database_1.Member.findOne({
            where: { id: user_id, guild_id },
            relations: { roles: true },
        })
        : null;
    const badges = [];
    const badgeIds = (user.badge_ids ?? []).filter((id) => !user.federated_instance || id !== util_1.STAFF_BADGE_ID);
    if (badgeIds.length)
        badges.push(...(await database_1.Badge.find({ where: { id: (0, typeorm_1.In)(badgeIds) } })));
    const badgeRole = user.federated_instance || user.badge_ids?.includes(util_1.STAFF_BADGE_ID) ? null : (0, util_2.staffBadgeRole)(user.id, await (0, util_2.loadStaffRoles)());
    if (badgeRole) {
        const staffBadge = await (0, util_1.ensureStaffBadge)();
        badges.unshift(database_1.Badge.create({ id: `staff-role-${badgeRole.id}`, description: `${(0, util_2.instanceName)()} ${badgeRole.name}`, icon: staffBadge.icon, link: staffBadge.link }));
    }
    badges.push(...(0, prideBadges_1.prideBadges)(user.pride_badges));
    const connected_accounts = user.connected_accounts
        .filter((x) => x.visibility != 0)
        .map((x) => ({
        id: x.id,
        type: x.type,
        name: x.name,
        verified: x.verified ?? false,
        ...(x.metadata_visibility != 0 && x.metadata_ ? { metadata: x.metadata_ } : {}),
    }));
    res.json({
        user: { ...user.toPartialUser(), bio: user.bio ?? "" },
        connected_accounts,
        premium_since: null,
        premium_type: user.premium_type,
        premium_guild_since: null,
        profile_themes_experiment_bucket: 4,
        user_profile: (0, util_1.profileMetadata)(user),
        badges: (0, badgeSettings_1.arrangeBadges)(badges.filter((badge) => !(0, profile_1.isSubscriptionBadge)(badge)), (0, badgeSettings_1.badgeSettings)(user)).visible,
        guild_badges: [],
        widgets: user.profile_widgets ?? [],
        legacy_username: null,
        ...(user.bot ? { application: await (0, Application_1.profileApplication)(user.id) } : {}),
        ...(mutual_guilds ? { mutual_guilds } : {}),
        ...(mutual_friends ? { mutual_friends } : {}),
        ...(mutual_friends_count !== undefined ? { mutual_friends_count } : {}),
        ...(guild_member
            ? {
                guild_member: {
                    ...guild_member.toPublicMember(),
                    roles: guild_member.roles.filter((x) => x.id !== guild_id).map((x) => x.id),
                    user: user.toPartialUser(),
                },
                guild_member_profile: (0, util_1.profileMetadata)(guild_member),
            }
            : {}),
    });
});
router.patch("/", (0, middlewares_1.route)({ requestBody: "UserProfileModifySchema" }), async (req, res) => {
    if (![req.user_id, "@me"].includes(`${req.params.user_id}`))
        throw util_2.DiscordApiErrors.MISSING_ACCESS;
    const body = req.body;
    const user = await database_1.User.findOneOrFail({
        where: { id: req.user_id },
        select: Object.fromEntries([...schemas_1.PrivateUserProjection, "profile_collectibles"].map((i) => [i, true])),
        relations: { avatar_decoration: true },
    });
    const publicBefore = JSON.stringify(user.toPublicUser());
    const { maxBio, maxPronouns } = util_2.Config.get().limits.user;
    if (body.bio && body.bio.length > maxBio)
        throw (0, util_2.FieldErrors)({
            bio: {
                code: "BIO_INVALID",
                message: `Bio must be less than ${maxBio} in length`,
            },
        });
    if (body.pronouns && body.pronouns.length > maxPronouns)
        throw (0, util_2.FieldErrors)({
            pronouns: {
                code: "PRONOUNS_INVALID",
                message: `Pronouns must be less than ${maxPronouns} in length`,
            },
        });
    if (body.bio !== undefined)
        user.bio = body.bio ?? "";
    if (body.pronouns !== undefined)
        Object.assign(user, { pronouns: body.pronouns || null });
    if (body.accent_color !== undefined)
        Object.assign(user, { accent_color: body.accent_color });
    if (body.theme_colors !== undefined)
        Object.assign(user, { theme_colors: body.theme_colors });
    if (body.banner !== undefined)
        Object.assign(user, {
            banner: body.banner ? await (0, util_2.handleFile)(`/banners/${req.user_id}`, body.banner) : null,
        });
    if (body.collectibles_sku_ids !== undefined || body.profile_effect_id !== undefined)
        user.profile_collectibles = await (0, util_1.resolveProfileCollectibles)(user.profile_collectibles, body.collectibles_sku_ids, body.profile_effect_id);
    await user.save();
    await (0, util_2.emitEvent)({
        event: "USER_UPDATE",
        user_id: req.user_id,
        data: { ...user.toPrivateUser(), authenticator_types: await (0, util_1.authenticatorTypes)(req.user_id) },
    });
    if (JSON.stringify(user.toPublicUser()) !== publicBefore)
        await (0, util_2.broadcastUserUpdate)(req.user_id);
    res.json((0, util_1.profileMetadata)(user));
});
exports.default = router;
//# sourceMappingURL=profile.js.map