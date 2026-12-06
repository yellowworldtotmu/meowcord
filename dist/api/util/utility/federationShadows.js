"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.isShadow = exports.profileOf = void 0;
exports.upsertShadows = upsertShadows;
exports.applyProfile = applyProfile;
exports.refreshRemoteProfile = refreshRemoteProfile;
exports.fetchRemoteProfile = fetchRemoteProfile;
exports.ensureShadow = ensureShadow;
exports.lookupRemoteHandle = lookupRemoteHandle;
exports.actorBlocked = actorBlocked;
exports.publicProfile = publicProfile;
const typeorm_1 = require("typeorm");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const federation_1 = require("./federation");
const federationIds_1 = require("./federationIds");
const federationMedia_1 = require("./federationMedia");
const federationMoves_1 = require("./federationMoves");
const federationNetwork_1 = require("./federationNetwork");
const federationQuota_1 = require("./federationQuota");
const remoteBadges_1 = require("./remoteBadges");
const PROFILE_KEYS = [
    "global_name",
    "avatar",
    "avatar_decoration_data",
    "collectibles",
    "banner",
    "accent_color",
    "pronouns",
    "bio",
    "public_flags",
    "avatar_corner_radius",
];
const REFRESH_INTERVAL = 60_000;
const refreshed = new Map();
const profileOf = (user) => ({
    username: user.username,
    global_name: user.global_name ?? null,
    avatar: user.avatar ?? null,
    avatar_decoration_data: user.avatar_decoration_data ?? null,
    collectibles: user.collectibles ?? null,
    banner: user.banner ?? null,
    accent_color: user.accent_color ?? null,
    pronouns: user.pronouns ?? null,
    bio: user.bio ?? "",
    public_flags: Number(user.public_flags ?? 0),
    avatar_corner_radius: (0, util_1.readAvatarCornerRadius)(user.avatar_corner_radius),
});
exports.profileOf = profileOf;
const text = (value, max) => (typeof value === "string" ? value.slice(0, max) : null);
const cleanProfile = (raw, instance) => ({
    username: (0, util_1.remoteHandle)(text(raw.username, 64) || "unknown", instance),
    global_name: text(raw.global_name, 32),
    avatar: text(raw.avatar, 128),
    avatar_decoration_data: (0, util_1.readDecoration)(raw.avatar_decoration_data),
    collectibles: (0, util_1.readCollectibles)(raw.collectibles),
    banner: text(raw.banner, 128),
    accent_color: Number.isSafeInteger(raw.accent_color) ? raw.accent_color : null,
    pronouns: text(raw.pronouns, 40),
    bio: text(raw.bio, 190) ?? "",
    public_flags: (0, util_1.remotePublicFlags)(raw.public_flags),
    avatar_corner_radius: (0, util_1.readAvatarCornerRadius)(raw.avatar_corner_radius),
});
const placeholderProfile = (canonical, instance) => cleanProfile({ username: `user${((0, util_1.parseCanonicalId)(canonical)?.id ?? "").slice(-6)}` }, instance);
const PROFILE_FETCH_LIMIT = 1000;
const profileQueue = new Map();
let fetchingProfiles = false;
const queueProfileFetch = (local_id, canonical) => {
    if (profileQueue.size >= PROFILE_FETCH_LIMIT)
        return;
    profileQueue.set(local_id, canonical);
    if (fetchingProfiles)
        return;
    fetchingProfiles = true;
    void (async () => {
        for (const [local, remote] of profileQueue) {
            profileQueue.delete(local);
            const profile = await fetchRemoteProfile(remote).catch(() => null);
            if (profile)
                await applyProfile(local, remote, profile).catch(() => undefined);
        }
    })().finally(() => {
        fetchingProfiles = false;
    });
};
const isShadow = (user) => !!user?.federated_instance;
exports.isShadow = isShadow;
async function createShadow(local_id, canonical, instance, profile, bot) {
    await (0, federationQuota_1.assertQuota)("shadows", instance);
    const parsed = (0, util_1.parseCanonicalId)(canonical);
    const created = util_1.SNOWFLAKE.test(parsed.id) ? new Date(util_1.Snowflake.timestampOf(parsed.id)) : new Date();
    const settings = database_1.UserSettings.create({ locale: "en-US" });
    const user = database_1.User.create({
        id: local_id,
        ...profile,
        avatar: profile.avatar ?? undefined,
        banner: profile.banner ?? undefined,
        accent_color: profile.accent_color ?? undefined,
        pronouns: profile.pronouns ?? undefined,
        avatar_decoration_data: (profile.avatar_decoration_data ?? undefined),
        collectibles: (profile.collectibles ?? undefined),
        discriminator: "0",
        federated_instance: instance,
        created_at: created,
        data: { valid_tokens_since: new Date(0) },
        settings,
        premium: false,
        premium_type: 0,
        rights: util_1.Config.get().register.defaultRights,
        verified: true,
        bot,
        fingerprints: [],
    });
    try {
        await settings.save();
        await user.save();
        (0, federationQuota_1.quotaAdded)("shadows", instance);
    }
    catch (error) {
        await settings.remove().catch(() => undefined);
        if (!(await database_1.User.exists({ where: { id: local_id } })))
            throw error;
    }
}
async function upsertShadows(users) {
    if (!users.length)
        return;
    const unique = [...new Map(users.map((user) => [user.local_id, user])).values()];
    const existing = await database_1.User.find({
        where: { id: (0, typeorm_1.In)(unique.map((user) => user.local_id)) },
        select: {
            id: true,
            username: true,
            federated_instance: true,
            global_name: true,
            avatar: true,
            avatar_decoration_data: true,
            collectibles: true,
            banner: true,
            accent_color: true,
            pronouns: true,
            bio: true,
            public_flags: true,
            avatar_corner_radius: true,
        },
    });
    const byId = new Map(existing.map((user) => [user.id, user]));
    for (const user of unique) {
        const row = byId.get(user.local_id);
        const trusted = user.trusted !== false;
        const profile = trusted ? cleanProfile(user.object, user.instance) : placeholderProfile(user.canonical, user.instance);
        if (!row) {
            await createShadow(user.local_id, user.canonical, user.instance, profile, trusted && user.object.bot === true);
            if (!trusted)
                queueProfileFetch(user.local_id, user.canonical);
            continue;
        }
        if (!trusted || row.federated_instance !== user.instance)
            continue;
        if (Date.now() - (refreshed.get(row.id) ?? 0) < REFRESH_INTERVAL)
            continue;
        const changes = Object.fromEntries(["username", ...PROFILE_KEYS].filter((key) => key in user.object || key === "username").map((key) => [key, profile[key]]));
        const changed = Object.entries(changes).some(([key, value]) => JSON.stringify(row[key] ?? null) !== JSON.stringify(value ?? null));
        refreshed.set(row.id, Date.now());
        if (refreshed.size > 50_000)
            refreshed.clear();
        if (changed)
            await database_1.User.update({ id: row.id }, changes);
    }
}
async function applyProfile(local_id, canonical, raw) {
    const parsed = (0, util_1.parseCanonicalId)(canonical);
    if (!parsed || !raw || typeof raw !== "object")
        return;
    const { badges, ...profile } = raw;
    await (0, util_1.localizeDecorations)(profile, parsed.instance, (0, federationIds_1.localDecorationSkus)(parsed.instance));
    await upsertShadows([{ local_id, canonical, instance: parsed.instance, object: { ...profile, id: local_id } }]);
    if (badges !== undefined)
        await (0, remoteBadges_1.storeRemoteBadges)(local_id, parsed.instance, badges);
}
const BADGE_REFRESH_INTERVAL = 60_000;
const badgeRefreshes = new Map();
async function refreshRemoteProfile(local_id, canonical) {
    if (Date.now() - (badgeRefreshes.get(local_id) ?? 0) < BADGE_REFRESH_INTERVAL)
        return false;
    if (badgeRefreshes.size > 50_000)
        badgeRefreshes.clear();
    badgeRefreshes.set(local_id, Date.now());
    const profile = await fetchRemoteProfile(canonical).catch(() => null);
    if (!profile)
        return false;
    await applyProfile(local_id, canonical, profile);
    return true;
}
async function fetchRemoteProfile(canonical) {
    const parsed = (0, util_1.parseCanonicalId)(canonical);
    if (!parsed)
        return null;
    const response = await (0, federationNetwork_1.signedFetch)(parsed.instance, "GET", `/federation/v2/users/${encodeURIComponent(canonical)}`);
    if (response.status !== 200 || !response.body || typeof response.body !== "object")
        return null;
    return response.body;
}
async function ensureShadow(canonical, profile) {
    const parsed = (0, util_1.parseCanonicalId)(canonical);
    if (!parsed)
        throw new util_1.FederationRequestError("bad_request", "Not a canonical user id", 400);
    if (parsed.instance === (0, federationNetwork_1.ownInstance)())
        return parsed.id;
    const local_id = (await (0, federationIds_1.localIds)([canonical])).get(canonical);
    const exists = await database_1.User.findOne({ where: { id: local_id }, select: { id: true, federated_instance: true } });
    if (exists && exists.federated_instance !== parsed.instance)
        throw new util_1.FederationRequestError("bad_request", "That id belongs to another object", 400);
    const source = profile ?? (exists ? null : await fetchRemoteProfile(canonical).catch(() => null));
    if (source)
        await applyProfile(local_id, canonical, source);
    else if (!exists)
        await createShadow(local_id, canonical, parsed.instance, cleanProfile({ username: `user${parsed.id.slice(-6)}` }, parsed.instance), false);
    return local_id;
}
async function lookupRemoteHandle(handle) {
    const at = handle.lastIndexOf("@");
    const name = handle.slice(0, at).trim().toLowerCase();
    const written = handle
        .slice(at + 1)
        .trim()
        .toLowerCase();
    if (at <= 0 || !name || !(0, util_1.isInstanceId)(written))
        throw new util_1.FederationRequestError("bad_request", "A handle looks like name@instance", 400);
    const instance = (0, federationMoves_1.resolveInstanceId)(written);
    if (instance === (0, federationNetwork_1.ownInstance)()) {
        const user = await database_1.User.findOne({ where: { username: name, discriminator: "0" }, select: { id: true } });
        return user?.id ?? null;
    }
    const existing = await database_1.User.findOne({ where: { username: (0, util_1.remoteHandle)(name, instance), federated_instance: instance }, select: { id: true } });
    const response = await (0, federationNetwork_1.signedFetch)(instance, "GET", `/federation/v2/users/lookup?username=${encodeURIComponent(name)}`).catch((error) => {
        if (existing)
            return null;
        throw error;
    });
    if (!response)
        return existing?.id ?? null;
    if (response.status === 404)
        return null;
    if (response.status !== 200 || !response.body)
        throw new util_1.FederationRequestError("remote_error", `${instance} answered ${response.status}`, 502);
    const canonical = response.body.id;
    const parsed = (0, util_1.parseCanonicalId)(canonical);
    if (!parsed || parsed.instance !== instance)
        throw new util_1.FederationRequestError("bad_response", `${instance} answered with a user of another instance`, 502);
    const { badges, ...profile } = response.body;
    return ensureShadow(canonical, { ...(await (0, federationMedia_1.rewriteRemoteMedia)(profile, instance)), ...(badges !== undefined && { badges }) });
}
async function actorBlocked(canonical) {
    const blocks = (0, util_1.blockSets)(await (0, federation_1.currentDocument)(), await (0, federation_1.localBlocks)());
    return blocks.user(canonical);
}
async function publicProfile(user) {
    return { ...(await (0, federationIds_1.toWire)({ ...(0, exports.profileOf)(user), id: user.id, bot: user.bot, discriminator: "0" })), badges: await (0, remoteBadges_1.homeBadges)(user.id) };
}
//# sourceMappingURL=federationShadows.js.map