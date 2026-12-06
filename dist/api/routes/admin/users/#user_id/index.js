"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ADMIN_USER_FIELD_RIGHTS = void 0;
const IdentityModeration_1 = require("@spacebar/util/util/IdentityModeration");
const express_1 = require("express");
const HTTPError_1 = require("lambert-server/HTTPError");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const schemas_1 = require("@spacebar/schemas");
const typeorm_1 = require("typeorm");
const util_2 = require("@spacebar/api/util");
const federatedAdmin_1 = require("@spacebar/api/util/utility/federatedAdmin");
const index_1 = require("../index");
const router = (0, express_1.Router)({ mergeParams: true });
exports.ADMIN_USER_FIELD_RIGHTS = {
    disabled: "MODERATE_USERS",
    suspended_until: "MODERATE_USERS",
    account_standing: "MODERATE_USERS",
    join_status: "MODERATE_USERS",
    verified: "SUPPORT_USERS",
    rights: "OPERATOR",
};
const loadUser = (id) => database_1.User.findOneOrFail({
    where: { id },
    select: Object.fromEntries([
        ...index_1.ADMIN_USER_COLUMNS,
        "bio",
        "premium_since",
        "pronouns",
        "banner",
        "accent_color",
        "theme_colors",
        "profile_collectibles",
        "collectibles",
        "avatar_decoration_data",
        "avatar_decoration_id",
    ].map((c) => [c, true])),
});
router.get("/", (0, middlewares_1.route)({
    right: "VIEW_USERS",
    spacebarOnly: true,
    description: "Get a user with their servers, session count and instance bans",
}), async (req, res) => {
    await (0, util_2.assertCanViewUser)(req, req.params.user_id);
    const user = await loadUser(req.params.user_id);
    const memberships = await database_1.Member.find({
        where: { id: user.id },
        select: { guild_id: true, joined_at: true },
    });
    const guilds = memberships.length
        ? await database_1.Guild.find({
            where: { id: (0, typeorm_1.In)(memberships.map((m) => m.guild_id)) },
            select: { id: true, name: true, icon: true, owner_id: true },
        })
        : [];
    const [sessions, bans, registration, federated] = await Promise.all([
        database_1.Session.find({ where: { user_id: user.id }, select: { session_id: true, last_seen_ip: true, last_seen: true, created_at: true } }),
        database_1.InstanceBan.find({ where: { user_id: user.id } }),
        database_1.User.findOne({ where: { id: user.id }, select: { id: true, registration_ip: true } }),
        user.federated_instance ? database_1.FederatedObject.findOne({ where: { local_id: user.id }, select: { local_id: true, canonical: true } }) : null,
    ]);
    const registrationIp = (0, util_2.normalizeIp)(registration?.registration_ip);
    const seen = new Map();
    if (registrationIp)
        seen.set(registrationIp, { ip: registrationIp, sessions: 0, last_seen: user.created_at ?? null, registration: true });
    for (const session of sessions) {
        const ip = (0, util_2.normalizeIp)(session.last_seen_ip);
        if (!ip)
            continue;
        const at = session.last_seen ?? session.created_at ?? null;
        const entry = seen.get(ip) ?? { ip, sessions: 0, last_seen: null, registration: false };
        entry.sessions++;
        if (at && (!entry.last_seen || at > entry.last_seen))
            entry.last_seen = at;
        seen.set(ip, entry);
    }
    const accounts = await (0, util_2.listIps)({ ips: [...seen.keys()], limit: 100, offset: 0 });
    const byIp = new Map(accounts.ips.map((row) => [row.ip, row]));
    res.json({
        ...(0, index_1.pickAdminUser)(user),
        bio: user.bio,
        premium_since: user.premium_since ?? null,
        pronouns: user.pronouns ?? "",
        banner: user.banner ?? null,
        accent_color: user.accent_color ?? null,
        theme_colors: user.theme_colors ?? null,
        avatar_decoration_sku_id: user.avatar_decoration_data?.sku_id ?? user.avatar_decoration_id ?? null,
        nameplate_sku_id: user.collectibles?.nameplate?.sku_id ?? null,
        collectibles_sku_ids: (user.profile_collectibles ?? []).map((item) => item.sku_id),
        profile_collectibles: user.profile_collectibles ?? [],
        guilds: guilds.map((g) => ({
            id: g.id,
            name: g.name,
            icon: g.icon ?? null,
            owner: g.owner_id === user.id,
        })),
        session_count: sessions.length,
        registration_ip: registrationIp,
        ips: [...seen.values()]
            .sort((a, b) => (b.last_seen?.getTime() ?? 0) - (a.last_seen?.getTime() ?? 0))
            .map((entry) => ({
            ...entry,
            accounts: byIp.get(entry.ip)?.accounts ?? 1,
            ban_id: byIp.get(entry.ip)?.ban_id ?? null,
        })),
        instance_bans: bans.map((b) => ({ id: b.id, reason: b.reason, created_at: b.created_at, spread: b.is_from_other_instance_ban, ip: b.ip_address ?? null })),
        canonical: federated?.canonical ?? null,
    });
});
router.patch("/", (0, middlewares_1.route)({
    right: "VIEW_USERS",
    spacebarOnly: true,
    requestBody: "AdminUserUpdateSchema",
    description: "Edit a user. Profile fields need MANAGE_USERS, `disabled`, `suspended_until`, `account_standing` and `join_status` need MODERATE_USERS, `verified` needs SUPPORT_USERS and `rights` needs OPERATOR. Staff at or above your own role can't be edited.",
}), async (req, res) => {
    const body = req.body;
    const missing = [...new Set(Object.keys(body).map((field) => exports.ADMIN_USER_FIELD_RIGHTS[field] ?? "MANAGE_USERS"))].filter((right) => !req.rights.has(right));
    if (missing.length)
        throw new HTTPError_1.HTTPError(`You are missing the following rights ${missing.join(", ")}`, 403);
    const user = await loadUser(req.params.user_id);
    const callerIsOperator = req.rights.has("OPERATOR");
    const targetIsOperator = new util_1.Rights(user.rights).has("OPERATOR");
    const isSelf = user.id === req.user_id;
    const hadAdminAccess = (0, util_2.hasAdminPanelAccess)(user.rights);
    if (targetIsOperator && !callerIsOperator && !isSelf)
        throw new HTTPError_1.HTTPError("Only operators can edit other operators", 403);
    (0, index_1.assertCanManage)(req, user);
    (0, federatedAdmin_1.assertShadowUserEditable)(user, Object.keys(body).filter((key) => body[key] !== undefined), federatedAdmin_1.SHADOW_USER_LOCAL_FIELDS);
    if (isSelf && (body.disabled || body.account_standing === schemas_1.AccountStandingState.SUSPENDED))
        throw new HTTPError_1.HTTPError("You can't disable or suspend your own account", 400);
    if (isSelf && (body.account_standing !== undefined || body.join_status !== undefined))
        throw new HTTPError_1.HTTPError("You can't change your own standing or approval", 403);
    // only some columns are loaded, and the entity has class-level defaults (system, mfa_enabled, ...) for the rest,
    // so save() would write those defaults over the real values. Only the columns this request changes get written
    if (body.username !== undefined && body.username.trim() !== user.username)
        (0, IdentityModeration_1.assertIdentityNameAllowed)(body.username);
    (0, IdentityModeration_1.assertIdentityNameAllowed)(body.global_name, "global_name");
    const changed = new Set();
    if (body.rights !== undefined) {
        if (!callerIsOperator)
            throw new HTTPError_1.HTTPError("Only operators can change rights", 403);
        if (!/^\d+$/.test(body.rights))
            throw new HTTPError_1.HTTPError("rights must be a decimal bitfield string", 400);
        if (isSelf && !new util_1.Rights(body.rights).has("OPERATOR"))
            throw new HTTPError_1.HTTPError("You can't remove OPERATOR from yourself", 400);
        user.rights = body.rights;
        changed.add("rights");
    }
    const set = (key, value) => {
        user[key] = value;
        changed.add(key);
    };
    if (body.hide_premium_badge !== undefined)
        set("hide_premium_badge", body.hide_premium_badge);
    const standingBefore = body.account_standing !== undefined ? await (0, util_2.currentStanding)(user.id) : null;
    if (body.account_standing !== undefined)
        set("account_standing", body.account_standing);
    if (body.tag !== undefined) {
        if (!callerIsOperator && [body.tag, (0, index_1.userTag)(user)].some((tag) => tag === "official" || tag === "system"))
            throw new HTTPError_1.HTTPError("Only operators can give or remove the official and system tags", 403);
        (0, index_1.applyUserTag)(user, body.tag);
        changed.add("public_flags").add("flags");
    }
    if (body.badge_ids !== undefined) {
        const ids = [...new Set(body.badge_ids)];
        const known = ids.length ? await database_1.Badge.find({ where: { id: (0, typeorm_1.In)(ids) }, select: { id: true } }) : [];
        const unknown = ids.filter((id) => !known.some((b) => b.id === id));
        if (unknown.length)
            throw new HTTPError_1.HTTPError(`Unknown badge: ${unknown.join(", ")}`, 400);
        set("badge_ids", ids);
    }
    if (body.username !== undefined && body.username.trim() !== user.username) {
        const username = body.username.trim();
        if (username.length < 2)
            throw new HTTPError_1.HTTPError("Username must contain at least two characters", 400);
        if (!user.bot)
            database_1.User.assertUsernameAllowed(username);
        if (user.discriminator === "0")
            util_2.Pomelo.validate(username);
        if (await database_1.User.exists({
            where: { username, discriminator: user.discriminator, id: (0, typeorm_1.Not)(user.id) },
        }))
            throw new HTTPError_1.HTTPError("This username is already in use", 400);
        set("username", username);
    }
    if (body.avatar_decoration_sku_id !== undefined) {
        const item = body.avatar_decoration_sku_id ? await util_1.Collectibles.item(body.avatar_decoration_sku_id, util_1.CollectibleItemType.AVATAR_DECORATION) : null;
        if (body.avatar_decoration_sku_id && !item?.asset)
            throw new HTTPError_1.HTTPError("Choose an existing avatar decoration", 400);
        set("avatar_decoration_id", undefined);
        set("avatar_decoration_data", item ? { asset: item.asset, sku_id: item.sku_id, expires_at: null } : undefined);
    }
    if (body.nameplate_sku_id !== undefined) {
        const item = body.nameplate_sku_id ? await util_1.Collectibles.item(body.nameplate_sku_id, util_1.CollectibleItemType.NAMEPLATE) : null;
        if (body.nameplate_sku_id && !item?.asset)
            throw new HTTPError_1.HTTPError("Choose an existing nameplate", 400);
        set("collectibles", {
            ...user.collectibles,
            nameplate: item
                ? {
                    sku_id: item.sku_id,
                    asset: item.asset,
                    label: item.label ?? "",
                    palette: item.palette ?? "",
                    expires_at: null,
                }
                : null,
        });
    }
    if (body.collectibles_sku_ids && body.collectibles_sku_ids.length > 2)
        throw new HTTPError_1.HTTPError("Choose at most one profile effect and one frame", 400);
    if (body.collectibles_sku_ids !== undefined)
        set("profile_collectibles", await (0, util_2.resolveProfileCollectibles)(user.profile_collectibles, body.collectibles_sku_ids));
    if (body.pronouns !== undefined)
        set("pronouns", body.pronouns);
    if (body.accent_color !== undefined)
        set("accent_color", body.accent_color ?? undefined);
    if (body.theme_colors !== undefined) {
        if (body.theme_colors && (body.theme_colors.length !== 2 || body.theme_colors.some((color) => !Number.isInteger(color) || color < 0 || color > 16777215)))
            throw new HTTPError_1.HTTPError("Theme colors must be integers between 0 and 16777215", 400);
        set("theme_colors", body.theme_colors ?? undefined);
    }
    for (const field of ["avatar", "banner"]) {
        if (body[field] !== undefined)
            set(field, body[field] ? await (0, util_1.handleFile)(`/${field}s/${user.id}`, body[field]) : undefined);
    }
    if (body.global_name !== undefined) {
        set("global_name", body.global_name?.trim() || null);
    }
    if (body.bio !== undefined)
        set("bio", body.bio);
    if (body.disabled !== undefined) {
        set("disabled", body.disabled);
        set("flags", (0, util_2.withStaffDisabled)(user.flags, body.disabled));
    }
    if (body.suspended_until !== undefined) {
        const until = body.suspended_until === null ? null : new Date(body.suspended_until);
        if (until && (Number.isNaN(until.getTime()) || isSelf))
            throw new HTTPError_1.HTTPError("Choose a valid suspension end, and don't suspend yourself", 400);
        set("suspended_until", until);
    }
    if (body.join_status !== undefined)
        set("join_status", body.join_status);
    if (body.verified !== undefined)
        set("verified", body.verified);
    if (body.premium_type !== undefined) {
        if (body.premium_type > 0 && !user.premium_type)
            set("premium_since", new Date());
        set("premium_type", body.premium_type);
        set("premium", body.premium_type > 0);
    }
    if (body.rights !== undefined) {
        await (0, util_2.syncStaffBadge)(user, hadAdminAccess);
        changed.add("badge_ids");
    }
    if (changed.size)
        await database_1.User.update({ id: user.id }, Object.fromEntries([...changed].map((key) => [key, user[key] ?? null])));
    if (user.disabled ||
        user.account_standing === schemas_1.AccountStandingState.SUSPENDED ||
        (user.suspended_until && new Date(user.suspended_until).getTime() > Date.now()) ||
        user.join_status === "rejected")
        await (0, util_2.endUserSessions)([user.id], "Account suspended");
    if (standingBefore !== null)
        await (0, util_2.notifyStandingDrop)(user.id, standingBefore, await (0, util_2.currentStanding)(user.id));
    const updated = await database_1.User.findOneOrFail({
        where: { id: user.id },
        select: Object.fromEntries(schemas_1.PrivateUserProjection.map((i) => [i, true])),
    });
    await (0, util_1.emitEvent)({
        event: "USER_UPDATE",
        user_id: user.id,
        data: updated,
    });
    if (changed.has("verified"))
        await (0, util_1.emitRequiredAction)(user.id);
    if (changed.size)
        await (0, util_1.broadcastUserUpdate)(user.id);
    res.json((0, index_1.pickAdminUser)(await loadUser(user.id)));
});
exports.default = router;
//# sourceMappingURL=index.js.map