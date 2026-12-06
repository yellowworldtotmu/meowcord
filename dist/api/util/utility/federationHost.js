"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.visibleChannels = visibleChannels;
exports.buildSnapshot = buildSnapshot;
exports.hostJoin = hostJoin;
exports.hostSnapshot = hostSnapshot;
exports.hostUser = hostUser;
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const schemas_1 = require("@spacebar/schemas");
const federation_1 = require("./federation");
const federationIds_1 = require("./federationIds");
const federationNetwork_1 = require("./federationNetwork");
const federationRelay_1 = require("./federationRelay");
const federationShadows_1 = require("./federationShadows");
const SNAPSHOT_MEMBERS = 1000;
const THREAD_TYPES = new Set([schemas_1.ChannelType.GUILD_NEWS_THREAD, schemas_1.ChannelType.GUILD_PUBLIC_THREAD, schemas_1.ChannelType.GUILD_PRIVATE_THREAD]);
async function visibleChannels(guild_id, user_id, channels) {
    const permission = await (0, util_1.getPermission)(user_id, guild_id).catch(() => null);
    if (!permission)
        return [];
    const all = channels ?? (await database_1.Channel.find({ where: { guild_id } }));
    return all.filter((channel) => {
        if (THREAD_TYPES.has(channel.type))
            return false;
        const perms = permission.has("ADMINISTRATOR") ? permission : permission.overwriteChannel(channel.permission_overwrites ?? []);
        return perms.has("VIEW_CHANNEL");
    });
}
async function buildSnapshot(guild_id, user_id) {
    const guild = await database_1.Guild.findOneOrFail({ where: { id: guild_id }, relations: { roles: true, emojis: true, stickers: true, channels: true }, relationLoadStrategy: "query" });
    const channels = await visibleChannels(guild_id, user_id, guild.channels);
    const ordering = await database_1.Guild.findOneOrFail({ where: { id: guild_id }, select: { id: true, channel_ordering: true } });
    for (const channel of channels)
        channel.position = await database_1.Channel.calculatePosition(channel.id, guild_id, ordering);
    const members = await database_1.Member.find({ where: { guild_id }, relations: { user: true, roles: true }, take: SNAPSHOT_MEMBERS, order: { joined_at: "ASC" } });
    const self = members.find((member) => member.id === user_id) ?? (await database_1.Member.findOne({ where: { guild_id, id: user_id }, relations: { user: true, roles: true } }));
    if (!self)
        throw new util_1.FederationRequestError("not_federated", "The actor isn't a member of this server", 403);
    const json = guild.toJSON();
    const visible = new Set(channels.map((channel) => channel.id));
    const voiceStates = (await database_1.VoiceState.find({ where: { guild_id } })).filter((state) => state.channel_id && visible.has(state.channel_id));
    return {
        guild: {
            ...json,
            voice_states: voiceStates.map((state) => state.toPublicVoiceState()),
            channels: channels.map((channel) => channel.toJSON()),
            roles: guild.roles.map((role) => role.toJSON()),
            emojis: guild.emojis.map((emoji) => emoji.toJSON()),
            stickers: guild.stickers,
            members: undefined,
            member_count: guild.member_count,
        },
        members: [...members.filter((member) => member.id !== user_id), self].map((member) => member.toPublicMember()),
        member: self.toPublicMember(),
    };
}
async function assertJoinable(guild) {
    if (!guild || guild.federated_instance || !guild.global_discovery)
        throw new util_1.FederationRequestError("not_federated", "This server doesn't take members from other instances", 403);
    const blocks = (0, util_1.blockSets)(await (0, federation_1.currentDocument)(), await (0, federation_1.localBlocks)());
    if (blocks.guild((0, util_1.canonicalId)(guild.id, (0, federationNetwork_1.ownInstance)())))
        throw new util_1.FederationRequestError("not_federated", "This server is blocked", 403);
}
async function hostJoin(req, sender, body) {
    const actor = (0, util_1.parseCanonicalId)(body.actor);
    if (!actor || actor.instance !== sender)
        throw new util_1.FederationRequestError("bad_actor", "The actor must be a user of the sending instance", 403);
    if (await (0, federationShadows_1.actorBlocked)(body.actor))
        throw new util_1.FederationRequestError("blocked", "The actor is blocked on this instance", 403);
    const code = typeof body.code === "string" ? body.code : "";
    if (!/^[A-Za-z0-9-]{1,64}$/.test(code))
        throw new util_1.FederationRequestError("unknown_invite", "Unknown invite", 404);
    const invite = await database_1.Invite.findOne({ where: { code: await database_1.Invite.resolveCode(code) } });
    if (!invite?.guild_id)
        throw new util_1.FederationRequestError("unknown_invite", "Unknown invite", 404);
    await assertJoinable(await database_1.Guild.findOne({ where: { id: invite.guild_id } }));
    const shadow = await (0, federationShadows_1.ensureShadow)(body.actor, body.profile);
    const joined = await (0, federationRelay_1.loopback)(req.socket.localPort ?? Number(process.env.PORT ?? 3001), shadow, "POST", `/invites/${encodeURIComponent(invite.code)}`, {});
    if (joined.status >= 300)
        return { status: joined.status, body: await (0, federationIds_1.toWire)(joined.body) };
    if (!(await database_1.Member.exists({ where: { id: shadow, guild_id: invite.guild_id } })))
        return { status: 200, body: await (0, federationIds_1.toWire)({ invite: joined.body, snapshot: null, pending: true }) };
    return { status: 200, body: await (0, federationIds_1.toWire)({ invite: joined.body, snapshot: await buildSnapshot(invite.guild_id, shadow) }) };
}
async function hostSnapshot(sender, guildCanonical, actorCanonical) {
    const guild = (0, util_1.parseCanonicalId)(guildCanonical);
    const actor = (0, util_1.parseCanonicalId)(actorCanonical);
    if (!guild || guild.instance !== (0, federationNetwork_1.ownInstance)())
        throw new util_1.FederationRequestError("unknown_guild", "Unknown server", 404);
    if (!actor || actor.instance !== sender)
        throw new util_1.FederationRequestError("bad_actor", "The actor must be a user of the sending instance", 403);
    await assertJoinable(await database_1.Guild.findOne({ where: { id: guild.id } }));
    const shadow = await (0, federationShadows_1.ensureShadow)(actorCanonical);
    if (!(await database_1.Member.exists({ where: { id: shadow, guild_id: guild.id } })))
        throw new util_1.FederationRequestError("not_federated", "The actor isn't a member of this server", 403);
    return (0, federationIds_1.toWire)(await buildSnapshot(guild.id, shadow));
}
async function hostUser(where) {
    const user = await database_1.User.findOne({
        where: { ...where, ...(where.username && { discriminator: "0" }) },
        select: {
            id: true,
            username: true,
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
            bot: true,
            deleted: true,
            disabled: true,
            federated_instance: true,
        },
    });
    if (!user || user.federated_instance || user.deleted || user.disabled)
        throw new util_1.FederationRequestError("unknown_user", "Unknown user", 404);
    return (0, federationShadows_1.publicProfile)(user);
}
//# sourceMappingURL=federationHost.js.map