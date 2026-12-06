"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.hasJoinIntent = exports.recordJoinIntent = exports.SERIALIZED_LIMITS = exports.clearMirrorCache = exports.invalidateMirror = void 0;
exports.serialized = serialized;
exports.mirrorInstance = mirrorInstance;
exports.ownedBy = ownedBy;
exports.upsertMirrorRole = upsertMirrorRole;
exports.upsertMirrorChannel = upsertMirrorChannel;
exports.upsertMirrorEmojis = upsertMirrorEmojis;
exports.upsertMirrorStickers = upsertMirrorStickers;
exports.upsertMirrorMember = upsertMirrorMember;
exports.removeMirrorMember = removeMirrorMember;
exports.upsertMirrorGuild = upsertMirrorGuild;
exports.syncMirrorChannels = syncMirrorChannels;
exports.deleteMirrorGuild = deleteMirrorGuild;
exports.upsertMirrorPrivateChannel = upsertMirrorPrivateChannel;
exports.guildCreatePayload = guildCreatePayload;
exports.emitGuildCreate = emitGuildCreate;
const typeorm_1 = require("typeorm");
const database_1 = require("@spacebar/database");
const schemas_1 = require("@spacebar/schemas");
const util_1 = require("@spacebar/util");
const federationIds_1 = require("./federationIds");
const federationQuota_1 = require("./federationQuota");
const isObject = (value) => !!value && typeof value === "object" && !Array.isArray(value);
const list = (value) => (Array.isArray(value) ? value.filter(isObject) : []);
const localId = (value) => (typeof value === "string" && /^\d{1,20}$/.test(value) ? value : null);
const mirrorCache = new Map();
const MIRROR_TTL = 30_000;
const invalidateMirror = (id) => mirrorCache.delete(id);
exports.invalidateMirror = invalidateMirror;
const clearMirrorCache = () => mirrorCache.clear();
exports.clearMirrorCache = clearMirrorCache;
exports.SERIALIZED_LIMITS = { perKey: 1024, keys: 10_000 };
const locks = new Map();
function serialized(key, work) {
    const existing = locks.get(key);
    if (existing ? existing.waiting >= exports.SERIALIZED_LIMITS.perKey : locks.size >= exports.SERIALIZED_LIMITS.keys)
        return Promise.reject(Object.assign(new Error(existing ? `Too much federated work is waiting for ${key}` : "Too many servers have federated work waiting"), {
            code: "FEDERATION_QUEUE_FULL",
        }));
    const lock = existing ?? { tail: Promise.resolve(), waiting: 0 };
    lock.waiting++;
    locks.set(key, lock);
    const run = lock.tail.then(work);
    lock.tail = run.then(() => undefined, () => undefined);
    void lock.tail.then(() => {
        if (--lock.waiting === 0 && locks.get(key) === lock)
            locks.delete(key);
    });
    return run;
}
async function mirrorInstance(kind, id) {
    const key = `${kind}:${id}`;
    const cached = mirrorCache.get(key);
    if (cached && Date.now() - cached.at < MIRROR_TTL)
        return cached.instance;
    const entity = kind === "guild" ? database_1.Guild : kind === "channel" ? database_1.Channel : database_1.User;
    const row = (await entity.findOne({ where: { id }, select: { id: true, federated_instance: true } }));
    const instance = row?.federated_instance ?? null;
    if (mirrorCache.size > 20_000)
        mirrorCache.clear();
    mirrorCache.set(key, { at: Date.now(), instance });
    return instance;
}
const columnsOf = (entity) => new Set((0, database_1.getDatabase)()
    .getMetadata(entity)
    .columns.filter((column) => !column.relationMetadata || column.propertyName.endsWith("_id"))
    .map((column) => column.propertyName));
const pick = (entity, data, skip = []) => {
    const columns = columnsOf(entity);
    return Object.fromEntries(Object.entries(data).filter(([key, value]) => columns.has(key) && !skip.includes(key) && value !== undefined));
};
async function ownedBy(instance, ids) {
    if (!instance || !ids.length)
        return new Set();
    const map = await (0, federationIds_1.canonicalIds)(ids);
    return new Set(ids.filter((id) => (0, util_1.parseCanonicalId)(map.get(id))?.instance === instance));
}
const JOIN_INTENT_TTL = 7 * 24 * 60 * 60 * 1000;
const joinIntents = new Map();
const recordJoinIntent = (instance, user_id, now = Date.now()) => {
    if (joinIntents.size >= 10_000)
        for (const [key, at] of joinIntents)
            if (now - at > JOIN_INTENT_TTL || joinIntents.size >= 10_000)
                joinIntents.delete(key);
    joinIntents.set(`${instance}:${user_id}`, now);
};
exports.recordJoinIntent = recordJoinIntent;
const hasJoinIntent = (instance, user_id, now = Date.now()) => {
    const at = instance ? joinIntents.get(`${instance}:${user_id}`) : undefined;
    return at !== undefined && now - at <= JOIN_INTENT_TTL;
};
exports.hasJoinIntent = hasJoinIntent;
const LOCAL_ONLY = ["federated_instance", "global_discovery", "global_discovery_hidden", "discovery_weight", "discovery_excluded", "channel_ordering"];
async function upsertMirrorRole(raw, guild_id) {
    (0, util_1.capRemoteRole)(raw);
    const id = localId(raw.id);
    if (!id)
        return;
    if (id !== guild_id && !(await ownedBy(await mirrorInstance("guild", guild_id), [id])).has(id))
        return;
    const values = pick(database_1.Role, raw, ["guild_id", "version"]);
    const existing = await database_1.Role.findOne({ where: { id } });
    if (existing && existing.guild_id !== guild_id)
        return;
    await database_1.Role.create({
        color: 0,
        hoist: false,
        managed: false,
        mentionable: false,
        permissions: "0",
        position: 0,
        flags: 0,
        name: "role",
        ...values,
        colors: (isObject(raw.colors) ? raw.colors : { primary_color: Number(raw.color ?? 0) }),
        id,
        guild_id,
    }).save();
}
async function upsertMirrorChannel(raw, instance, guild_id) {
    (0, util_1.capRemoteChannel)(raw);
    const id = localId(raw.id);
    if (!id || !(await ownedBy(instance, [id])).has(id))
        return null;
    const existing = await database_1.Channel.findOne({ where: { id }, select: { id: true, federated_instance: true, guild_id: true, type: true, e2ee_enabled_at: true } });
    if (existing && existing.federated_instance !== instance)
        return null;
    const values = pick(database_1.Channel, raw, ["guild_id", "owner_id", "last_message_id", "version", "e2ee_enabled_at", ...LOCAL_ONLY]);
    const enabledAt = typeof raw.e2ee_enabled_at === "string" && !Number.isNaN(Date.parse(raw.e2ee_enabled_at)) ? new Date(raw.e2ee_enabled_at) : null;
    const privateMirror = existing ? !existing.guild_id : !guild_id;
    const channel = database_1.Channel.create({
        ...values,
        id,
        type: existing && privateMirror ? existing.type : Number(raw.type ?? 0),
        e2ee_enabled_at: existing?.e2ee_enabled_at ?? enabledAt ?? (privateMirror ? new Date() : undefined),
        guild_id: guild_id ?? undefined,
        owner_id: localId(raw.owner_id) ?? undefined,
        last_message_id: localId(raw.last_message_id) ?? undefined,
        created_at: existing ? undefined : new Date(),
        federated_instance: instance,
        permission_overwrites: Array.isArray(raw.permission_overwrites)
            ? raw.permission_overwrites?.filter((overwrite) => localId(overwrite.id))
            : undefined,
        parent_id: guild_id ? (localId(raw.parent_id) ?? null) : undefined,
        nsfw: !!raw.nsfw,
    });
    await channel.save();
    (0, exports.invalidateMirror)(`channel:${id}`);
    return id;
}
async function ownDefinitions(guild_id, raw, entity) {
    const owned = await ownedBy(await mirrorInstance("guild", guild_id), raw.flatMap((entry) => localId(entry.id) ?? []));
    if (!owned.size)
        return owned;
    const elsewhere = await entity.find({ where: { id: (0, typeorm_1.In)([...owned]) }, select: { id: true, guild_id: true } });
    for (const row of elsewhere)
        if (row.guild_id !== guild_id)
            owned.delete(row.id);
    return owned;
}
async function upsertMirrorEmojis(guild_id, raw) {
    const emojis = raw.slice(0, util_1.REMOTE_LIST_LIMITS.emojis).map(util_1.capRemoteEmoji);
    const owned = await ownDefinitions(guild_id, emojis, database_1.Emoji);
    const ids = [...owned];
    await database_1.Emoji.delete(ids.length ? { guild_id, id: (0, typeorm_1.Not)((0, typeorm_1.In)(ids)) } : { guild_id });
    for (const emoji of emojis) {
        const id = localId(emoji.id);
        if (!id || !owned.has(id))
            continue;
        await database_1.Emoji.create({
            id,
            guild_id,
            name: String(emoji.name ?? "emoji").slice(0, 32),
            animated: !!emoji.animated,
            available: emoji.available !== false,
            managed: !!emoji.managed,
            require_colons: emoji.require_colons !== false,
            roles: Array.isArray(emoji.roles) ? emoji.roles.flatMap((role) => localId(role) ?? []) : [],
        }).save();
    }
}
async function upsertMirrorStickers(guild_id, raw) {
    const stickers = raw.slice(0, util_1.REMOTE_LIST_LIMITS.stickers).map(util_1.capRemoteSticker);
    const owned = await ownDefinitions(guild_id, stickers, database_1.Sticker);
    const ids = [...owned];
    await database_1.Sticker.delete(ids.length ? { guild_id, id: (0, typeorm_1.Not)((0, typeorm_1.In)(ids)) } : { guild_id });
    for (const sticker of stickers) {
        const id = localId(sticker.id);
        if (!id || !owned.has(id))
            continue;
        await database_1.Sticker.create({
            id,
            guild_id,
            name: String(sticker.name ?? "sticker").slice(0, 30),
            description: typeof sticker.description === "string" ? sticker.description : undefined,
            tags: typeof sticker.tags === "string" ? sticker.tags : undefined,
            available: sticker.available !== false,
            type: Number(sticker.type ?? 2),
            format_type: Number(sticker.format_type ?? 1),
        }).save();
    }
}
async function upsertMirrorMember(raw, guild_id, options = {}) {
    (0, util_1.capRemoteMember)(raw);
    const user = isObject(raw.user) ? raw.user : null;
    const user_id = localId(user?.id ?? raw.user_id ?? raw.id);
    const row = user_id ? await database_1.User.findOne({ where: { id: user_id }, select: { id: true, federated_instance: true } }) : null;
    if (!user_id || !row)
        return null;
    const existing = await database_1.Member.findOne({ where: { id: user_id, guild_id }, relations: { roles: true } });
    if (!existing && !row.federated_instance && options.joining !== user_id && !(0, exports.hasJoinIntent)(await mirrorInstance("guild", guild_id), user_id))
        return null;
    const roleIds = (Array.isArray(raw.roles) ? raw.roles.slice(0, util_1.REMOTE_LIST_LIMITS.roles) : []).flatMap((role) => localId(role) ?? []);
    const roles = roleIds.length ? await database_1.Role.find({ where: { id: (0, typeorm_1.In)(roleIds), guild_id }, select: { id: true } }) : [];
    const values = {
        nick: typeof raw.nick === "string" ? raw.nick : undefined,
        avatar: typeof raw.avatar === "string" ? raw.avatar : undefined,
        banner: typeof raw.banner === "string" ? raw.banner : undefined,
        pending: !!raw.pending,
        deaf: !!raw.deaf,
        mute: !!raw.mute,
        communication_disabled_until: typeof raw.communication_disabled_until === "string" ? new Date(raw.communication_disabled_until) : null,
        premium_since: typeof raw.premium_since === "string" ? new Date(raw.premium_since) : undefined,
        ...("avatar_decoration_data" in raw && { avatar_decoration_data: (0, util_1.readDecoration)(raw.avatar_decoration_data) }),
    };
    const everyone = database_1.Role.create({ id: guild_id });
    if (existing) {
        Object.assign(existing, values, { roles: [everyone, ...roles.filter((role) => role.id !== guild_id)] });
        await existing.save();
        return existing;
    }
    const member = database_1.Member.create({
        ...values,
        id: user_id,
        guild_id,
        joined_at: typeof raw.joined_at === "string" ? new Date(raw.joined_at) : new Date(),
        bio: "",
        roles: [everyone, ...roles.filter((role) => role.id !== guild_id)],
        settings: {
            guild_id: null,
            mute_config: null,
            mute_scheduled_events: false,
            flags: 0,
            hide_muted_channels: false,
            notify_highlights: 0,
            channel_overrides: {},
            message_notifications: 3,
            mobile_push: true,
            muted: false,
            suppress_everyone: false,
            suppress_roles: false,
            version: 0,
        },
    });
    try {
        await member.save();
    }
    catch (error) {
        if (!(await database_1.Member.exists({ where: { id: user_id, guild_id } })))
            throw error;
    }
    return member;
}
async function removeMirrorMember(user_id, guild_id) {
    await database_1.Member.delete({ id: user_id, guild_id });
    await (0, util_1.dropGuildTags)(guild_id, [user_id]);
}
async function upsertMirrorGuild(raw, instance) {
    (0, util_1.capRemoteGuild)(raw);
    const id = localId(raw.id);
    if (!id || !(await ownedBy(instance, [id])).has(id))
        return null;
    const existing = await database_1.Guild.findOne({ where: { id }, select: { id: true, federated_instance: true } });
    if (existing && existing.federated_instance !== instance)
        return null;
    if (!existing)
        await (0, federationQuota_1.assertQuota)("guilds", instance);
    const properties = isObject(raw.properties) ? { ...raw.properties, ...raw, properties: undefined } : raw;
    const values = pick(database_1.Guild, properties, [
        "owner_id",
        "afk_channel_id",
        "system_channel_id",
        "rules_channel_id",
        "public_updates_channel_id",
        "widget_channel_id",
        ...LOCAL_ONLY,
    ]);
    const defaults = util_1.Config.get().defaults.guild;
    const guild = database_1.Guild.create({
        presence_count: 0,
        member_count: 0,
        mfa_level: 0,
        preferred_locale: "en-US",
        premium_subscription_count: 0,
        premium_tier: 0,
        system_channel_flags: 4,
        nsfw_level: 0,
        verification_level: 0,
        explicit_content_filter: 0,
        default_message_notifications: 1,
        afk_timeout: defaults.afkTimeout,
        max_members: util_1.Config.get().limits.guild.maxMembers,
        max_presences: defaults.maxPresences,
        max_video_channel_users: defaults.maxVideoChannelUsers,
        region: util_1.Config.get().regions.default,
        welcome_screen: { enabled: false, description: "", welcome_channels: [] },
        features: [],
        ...values,
        name: String(properties.name ?? "Server").slice(0, 100),
        id,
        owner_id: localId(properties.owner_id) ?? undefined,
        channel_ordering: [],
        federated_instance: instance,
        global_discovery: false,
        global_discovery_hidden: false,
    });
    await guild.save();
    if (!existing)
        (0, federationQuota_1.quotaAdded)("guilds", instance);
    (0, exports.invalidateMirror)(`guild:${id}`);
    for (const role of list(raw.roles))
        await upsertMirrorRole(role, id);
    if (!(await database_1.Role.exists({ where: { id } })))
        await database_1.Role.create({
            id,
            guild_id: id,
            name: "@everyone",
            color: 0,
            colors: { primary_color: 0 },
            hoist: false,
            managed: false,
            mentionable: false,
            permissions: "0",
            position: 0,
            flags: 0,
        }).save();
    const channels = list(raw.channels);
    for (const channel of channels.filter((channel) => Number(channel.type) === schemas_1.ChannelType.GUILD_CATEGORY))
        await upsertMirrorChannel(channel, instance, id);
    for (const channel of channels.filter((channel) => Number(channel.type) !== schemas_1.ChannelType.GUILD_CATEGORY))
        await upsertMirrorChannel(channel, instance, id);
    if (Array.isArray(raw.emojis))
        await upsertMirrorEmojis(id, list(raw.emojis));
    if (Array.isArray(raw.stickers))
        await upsertMirrorStickers(id, list(raw.stickers));
    const channelRefs = Object.fromEntries(["afk_channel_id", "system_channel_id", "rules_channel_id", "public_updates_channel_id"].map((key) => [key, localId(properties[key]) ?? null]));
    const known = new Set((await database_1.Channel.find({ where: { guild_id: id }, select: { id: true } })).map((channel) => channel.id));
    await database_1.Guild.update({ id }, Object.fromEntries(Object.entries(channelRefs).map(([key, value]) => [key, value && known.has(value) ? value : null])));
    return id;
}
async function syncMirrorChannels(guild_id, instance, channels) {
    const ids = new Set();
    for (const channel of channels.filter((channel) => Number(channel.type) === schemas_1.ChannelType.GUILD_CATEGORY))
        ids.add((await upsertMirrorChannel(channel, instance, guild_id)) ?? "");
    for (const channel of channels.filter((channel) => Number(channel.type) !== schemas_1.ChannelType.GUILD_CATEGORY))
        ids.add((await upsertMirrorChannel(channel, instance, guild_id)) ?? "");
    return ids;
}
async function deleteMirrorGuild(guild_id) {
    const channels = await database_1.Channel.find({ where: { guild_id }, select: { id: true } });
    await database_1.Guild.delete({ id: guild_id, federated_instance: (0, typeorm_1.Not)((0, typeorm_1.IsNull)()) });
    await (0, util_1.dropGuildTags)(guild_id);
    (0, exports.invalidateMirror)(`guild:${guild_id}`);
    for (const channel of channels)
        (0, exports.invalidateMirror)(`channel:${channel.id}`);
}
async function upsertMirrorPrivateChannel(raw, instance, recipients, closed = []) {
    const id = await upsertMirrorChannel({ ...raw, guild_id: undefined }, instance, null);
    if (!id)
        return null;
    const current = await database_1.Recipient.find({ where: { channel_id: id } });
    const wanted = new Set(recipients);
    for (const row of current)
        if (!wanted.has(row.user_id))
            await database_1.Recipient.delete({ id: row.id });
    for (const user_id of wanted)
        if (!current.some((row) => row.user_id === user_id) && (await database_1.User.exists({ where: { id: user_id } })))
            await database_1.Recipient.create({ channel_id: id, user_id, closed: closed.includes(user_id) }).save();
    return id;
}
async function guildCreatePayload(guild_id, user_id) {
    const guild = await database_1.Guild.findOneOrFail({
        where: { id: guild_id },
        relations: Object.fromEntries(database_1.PublicGuildRelations.map((relation) => [relation, true])),
        relationLoadStrategy: "query",
    });
    const members = await database_1.Member.find({ where: { guild_id }, relations: { user: true, roles: true }, take: 100 });
    const self = members.find((member) => member.id === user_id) ?? (await database_1.Member.findOne({ where: { guild_id, id: user_id }, relations: { user: true, roles: true } }));
    return {
        ...new util_1.ReadyGuildDTO(guild).toJSON(),
        members: [...members.filter((member) => member.id !== user_id), ...(self ? [self] : [])].map((member) => member.toPublicMember()),
        member_count: guild.member_count,
        guild_hashes: {},
        guild_scheduled_events: [],
        joined_at: self?.joined_at ?? new Date(),
        presences: [],
        stage_instances: [],
        threads: [],
        embedded_activities: [],
        voice_states: (await database_1.VoiceState.find({ where: { guild_id } })).map((state) => state.toPublicVoiceState()),
    };
}
async function emitGuildCreate(guild_id, user_id) {
    await (0, util_1.emitEvent)({
        event: "GUILD_CREATE",
        data: (await guildCreatePayload(guild_id, user_id)),
        user_id,
        origin: "federation",
    });
}
//# sourceMappingURL=federationMirrors.js.map