"use strict";
// https://github.com/discordjs/discord.js/blob/master/src/util/Permissions.js
// Apache License Version 2.0 Copyright 2015 - 2021 Amish Shah
// @fc-license-skip
Object.defineProperty(exports, "__esModule", { value: true });
exports.Permissions = void 0;
exports.getPermission = getPermission;
exports.getGuildPermissions = getGuildPermissions;
const entities_1 = require("../../database/entities");
const BitField_1 = require("./BitField");
const HTTPError_1 = require("lambert-server/HTTPError");
const Constants_1 = require("./Constants");
const schemas_1 = require("@spacebar/schemas");
const typeorm_1 = require("typeorm");
const util_1 = require("@spacebar/util");
// BigInt doesn't have a bit limit (https://stackoverflow.com/questions/53335545/whats-the-biggest-bigint-value-in-js-as-per-spec)
// const CUSTOM_PERMISSION_OFFSET = BigInt(1) << BigInt(64); // 27 permission bits left for discord to add new ones
class Permissions extends BitField_1.BitField {
    cache = {};
    constructor(bits = 0) {
        super(bits);
        if (this.bitfield & Permissions.FLAGS.ADMINISTRATOR) {
            this.bitfield = Permissions.ALL_PERMISSIONS;
        }
    }
    static FLAGS = {
        CREATE_INSTANT_INVITE: (0, BitField_1.BitFlag)(0),
        KICK_MEMBERS: (0, BitField_1.BitFlag)(1),
        BAN_MEMBERS: (0, BitField_1.BitFlag)(2),
        ADMINISTRATOR: (0, BitField_1.BitFlag)(3),
        MANAGE_CHANNELS: (0, BitField_1.BitFlag)(4),
        MANAGE_GUILD: (0, BitField_1.BitFlag)(5),
        ADD_REACTIONS: (0, BitField_1.BitFlag)(6),
        VIEW_AUDIT_LOG: (0, BitField_1.BitFlag)(7),
        PRIORITY_SPEAKER: (0, BitField_1.BitFlag)(8),
        STREAM: (0, BitField_1.BitFlag)(9),
        VIEW_CHANNEL: (0, BitField_1.BitFlag)(10),
        SEND_MESSAGES: (0, BitField_1.BitFlag)(11),
        SEND_TTS_MESSAGES: (0, BitField_1.BitFlag)(12),
        MANAGE_MESSAGES: (0, BitField_1.BitFlag)(13),
        EMBED_LINKS: (0, BitField_1.BitFlag)(14),
        ATTACH_FILES: (0, BitField_1.BitFlag)(15),
        READ_MESSAGE_HISTORY: (0, BitField_1.BitFlag)(16),
        MENTION_EVERYONE: (0, BitField_1.BitFlag)(17),
        USE_EXTERNAL_EMOJIS: (0, BitField_1.BitFlag)(18),
        VIEW_GUILD_INSIGHTS: (0, BitField_1.BitFlag)(19),
        CONNECT: (0, BitField_1.BitFlag)(20),
        SPEAK: (0, BitField_1.BitFlag)(21),
        MUTE_MEMBERS: (0, BitField_1.BitFlag)(22),
        DEAFEN_MEMBERS: (0, BitField_1.BitFlag)(23),
        MOVE_MEMBERS: (0, BitField_1.BitFlag)(24),
        USE_VAD: (0, BitField_1.BitFlag)(25),
        CHANGE_NICKNAME: (0, BitField_1.BitFlag)(26),
        MANAGE_NICKNAMES: (0, BitField_1.BitFlag)(27),
        MANAGE_ROLES: (0, BitField_1.BitFlag)(28),
        MANAGE_WEBHOOKS: (0, BitField_1.BitFlag)(29),
        MANAGE_EMOJIS_AND_STICKERS: (0, BitField_1.BitFlag)(30),
        USE_APPLICATION_COMMANDS: (0, BitField_1.BitFlag)(31),
        REQUEST_TO_SPEAK: (0, BitField_1.BitFlag)(32),
        MANAGE_EVENTS: (0, BitField_1.BitFlag)(33),
        MANAGE_THREADS: (0, BitField_1.BitFlag)(34),
        CREATE_PUBLIC_THREADS: (0, BitField_1.BitFlag)(35),
        CREATE_PRIVATE_THREADS: (0, BitField_1.BitFlag)(36),
        USE_EXTERNAL_STICKERS: (0, BitField_1.BitFlag)(37),
        SEND_MESSAGES_IN_THREADS: (0, BitField_1.BitFlag)(38),
        USE_EMBEDDED_ACTIVITIES: (0, BitField_1.BitFlag)(39),
        MODERATE_MEMBERS: (0, BitField_1.BitFlag)(40),
        VIEW_CREATOR_MONETIZATION_ANALYTICS: (0, BitField_1.BitFlag)(41),
        USE_SOUNDBOARD: (0, BitField_1.BitFlag)(42),
        CREATE_GUILD_EXPRESSIONS: (0, BitField_1.BitFlag)(43),
        CREATE_EVENTS: (0, BitField_1.BitFlag)(44),
        USE_EXTERNAL_SOUNDS: (0, BitField_1.BitFlag)(45),
        SEND_VOICE_MESSAGES: (0, BitField_1.BitFlag)(46),
        DEPRECATED_USE_CLYDE_AI: (0, BitField_1.BitFlag)(47), // DEPRECATED
        SET_VOICE_CHANNEL_STATUS: (0, BitField_1.BitFlag)(48),
        SEND_POLLS: (0, BitField_1.BitFlag)(49),
        USE_EXTERNAL_APPS: (0, BitField_1.BitFlag)(50),
        UNUSED_13: (0, BitField_1.BitFlag)(51),
        BYPASS_SLOWMODE: (0, BitField_1.BitFlag)(52),
        /**
         * CUSTOM PERMISSIONS ideas:
         * - allow user to dm members
         * - allow user to pin messages (without MANAGE_MESSAGES)
         * - allow user to publish messages (without MANAGE_MESSAGES)
         */
        // CUSTOM_PERMISSION: BigInt(1) << BigInt(0) + CUSTOM_PERMISSION_OFFSET
    };
    static ALL_PERMISSIONS = Object.values(Permissions.FLAGS).reduce((total, val) => total | val, BigInt(0));
    static ELEVATED_PERMISSIONS = Permissions.FLAGS.ADMINISTRATOR |
        Permissions.FLAGS.KICK_MEMBERS |
        Permissions.FLAGS.BAN_MEMBERS |
        Permissions.FLAGS.MANAGE_CHANNELS |
        Permissions.FLAGS.MANAGE_GUILD |
        Permissions.FLAGS.MANAGE_MESSAGES |
        Permissions.FLAGS.MANAGE_ROLES |
        Permissions.FLAGS.MANAGE_WEBHOOKS |
        Permissions.FLAGS.MANAGE_EMOJIS_AND_STICKERS |
        Permissions.FLAGS.MANAGE_THREADS |
        Permissions.FLAGS.MODERATE_MEMBERS;
    any(permission, checkAdmin = true) {
        return (checkAdmin && super.any(Permissions.FLAGS.ADMINISTRATOR)) || super.any(permission);
    }
    /**
     * Checks whether the bitfield has a permission, or multiple permissions.
     */
    has(permission, checkAdmin = true) {
        return (checkAdmin && super.has(Permissions.FLAGS.ADMINISTRATOR)) || super.has(permission);
    }
    /**
     * Checks whether the bitfield has a permission, or multiple permissions, but throws an Error if user fails to match auth criteria.
     */
    hasThrow(permission) {
        if (!this.has("VIEW_CHANNEL"))
            throw Constants_1.DiscordApiErrors.MISSING_ACCESS;
        if (!this.has(permission))
            throw Constants_1.DiscordApiErrors.MISSING_PERMISSIONS;
        this.assertMfa(permission);
        return true;
    }
    hasWithMfa(permission) {
        if (!this.has(permission))
            return false;
        this.assertMfa(permission);
        return true;
    }
    mfaSatisfied(permission) {
        if (!this.cache?.guild?.mfa_level)
            return true;
        if (permission && (new Permissions(permission).bitfield & Permissions.ELEVATED_PERMISSIONS) === 0n)
            return true;
        return !!(this.cache.mfa_enabled ?? this.cache.user?.mfa_enabled);
    }
    assertMfa(permission) {
        if (!this.mfaSatisfied(permission))
            throw Constants_1.DiscordApiErrors.TWO_FACTOR_REQUIRED;
    }
    overwriteChannel(overwrites) {
        if (!overwrites)
            return this;
        if (!this.cache)
            throw new Error("permission cache not available");
        overwrites = overwrites.filter((x) => {
            if (x.type === schemas_1.ChannelPermissionOverwriteType.role && this.cache.roles?.some((r) => r.id === x.id))
                return true;
            if (x.type === schemas_1.ChannelPermissionOverwriteType.member && x.id == this.cache.user_id)
                return true;
            return false;
        });
        const everyoneId = this.cache.guild_id ?? this.cache.guild?.id;
        const bitfield = Permissions.channelPermission(overwrites, this.bitfield, everyoneId);
        return new Permissions(this.cache.mask === undefined ? bitfield : bitfield & this.cache.mask);
    }
    static channelPermission(overwrites, init, everyoneId) {
        const apply = (permission, deny, allow) => (permission & ~deny) | allow;
        const everyone = overwrites.find((x) => x.type === schemas_1.ChannelPermissionOverwriteType.role && x.id === everyoneId);
        const roles = overwrites.filter((x) => x.type === schemas_1.ChannelPermissionOverwriteType.role && x !== everyone);
        const members = overwrites.filter((x) => x.type === schemas_1.ChannelPermissionOverwriteType.member);
        let permission = init || BigInt(0);
        if (everyone)
            permission = apply(permission, BigInt(everyone.deny), BigInt(everyone.allow));
        permission = apply(permission, roles.reduce((deny, x) => deny | BigInt(x.deny), BigInt(0)), roles.reduce((allow, x) => allow | BigInt(x.allow), BigInt(0)));
        return members.reduce((total, x) => apply(total, BigInt(x.deny), BigInt(x.allow)), permission);
    }
    static rolePermission(roles) {
        // adds all permissions of all roles together (Bit OR)
        return roles.reduce((permission, role) => permission | BigInt(role.permissions || "0"), BigInt(0));
    }
    static finalPermission({ user, guild, channel, }) {
        if (user.id === "0")
            return new Permissions("ADMINISTRATOR"); // system user id
        if (guild?.owner_id === user.id)
            return new Permissions(Permissions.ALL);
        const roles = guild.roles.filter((x) => user.roles.includes(x.id));
        let permission = Permissions.rolePermission(roles);
        if (channel?.overwrites) {
            const overwrites = channel.overwrites.filter((x) => {
                if (x.type === schemas_1.ChannelPermissionOverwriteType.role && user.roles.includes(x.id))
                    return true;
                if (x.type === schemas_1.ChannelPermissionOverwriteType.member && x.id == user.id)
                    return true;
                return false;
            });
            permission = Permissions.channelPermission(overwrites, permission, guild.id);
        }
        if (channel?.recipient_ids) {
            if (channel?.owner_id === user.id)
                return new Permissions("ADMINISTRATOR");
            if (channel.recipient_ids.includes(user.id)) {
                // Default dm permissions
                return new Permissions([
                    "VIEW_CHANNEL",
                    "SEND_MESSAGES",
                    "STREAM",
                    "ADD_REACTIONS",
                    "EMBED_LINKS",
                    "ATTACH_FILES",
                    "READ_MESSAGE_HISTORY",
                    "MENTION_EVERYONE",
                    "USE_EXTERNAL_EMOJIS",
                    "CONNECT",
                    "SPEAK",
                    "MANAGE_CHANNELS",
                ]);
            }
            return new Permissions();
        }
        if (user.communication_disabled_until) {
            if (user.communication_disabled_until > new Date())
                return new Permissions(permission & Permissions.TIMED_OUT_MASK.bitfield);
            else {
                user.communication_disabled_until = null;
                entities_1.Member.update({ id: user.id, guild_id: guild.id }, { communication_disabled_until: null }).catch((_) => {
                    // ignored
                });
            }
        }
        if ((BigInt(user.flags) & schemas_1.UserFlags.FLAGS.QUARANTINED) === schemas_1.UserFlags.FLAGS.QUARANTINED) {
            permission = permission & Permissions.QUARANTINED_MASK.bitfield;
        }
        return new Permissions(permission);
    }
    static NONE = new Permissions(0);
    static TIMED_OUT_MASK = new Permissions(Permissions.FLAGS.VIEW_CHANNEL | Permissions.FLAGS.READ_MESSAGE_HISTORY);
    static AUTOMOD_QUARANTINE_MEMBER_FLAGS = 128 | 256 | 1024;
    static QUARANTINED_MASK = new Permissions(Permissions.FLAGS.VIEW_CHANNEL | Permissions.FLAGS.READ_MESSAGE_HISTORY | Permissions.FLAGS.CHANGE_NICKNAME);
    static DEFAULT_DM_PERMISSIONS = new Permissions(Permissions.FLAGS.VIEW_CHANNEL |
        Permissions.FLAGS.SEND_MESSAGES |
        Permissions.FLAGS.STREAM |
        Permissions.FLAGS.ADD_REACTIONS |
        Permissions.FLAGS.EMBED_LINKS |
        Permissions.FLAGS.ATTACH_FILES |
        Permissions.FLAGS.READ_MESSAGE_HISTORY |
        Permissions.FLAGS.MENTION_EVERYONE |
        Permissions.FLAGS.USE_EXTERNAL_EMOJIS |
        Permissions.FLAGS.CONNECT |
        Permissions.FLAGS.SPEAK |
        Permissions.FLAGS.MANAGE_CHANNELS |
        Permissions.FLAGS.CREATE_INSTANT_INVITE);
    static ALL = new Permissions(Object.values(Permissions.FLAGS).reduce((total, val) => total | val, BigInt(0)));
}
exports.Permissions = Permissions;
async function getPermission(user_id, guild_id, channel_id, opts = {}) {
    if (!user_id)
        throw new HTTPError_1.HTTPError("User not found");
    let channel;
    let member;
    let guild;
    let lurkerRoles;
    const user = opts.user?.id === user_id && opts.user.flags !== undefined && opts.user.mfa_enabled !== undefined
        ? opts.user
        : await entities_1.User.findOneOrFail({
            where: { id: user_id },
            select: { id: true, flags: true, mfa_enabled: true, bot: true },
        });
    const query = {
        relations: util_1.OrmUtils.keysToObject(["recipients", "thread_members", "thread_members.member", ...(opts.channel_relations || [])]), // TODO: cleanup
        select: util_1.OrmUtils.keysToObject(["type", "parent_id", "id", "recipients", "permission_overwrites", "owner_id", "guild_id", ...(opts.channel_select || [])]), // TODO: cleanup
    };
    if (typeof channel_id === "string") {
        channel = await entities_1.Channel.createQueryBuilder("permission_channel")
            .setFindOptions({ where: { id: channel_id }, ...query })
            .getOneOrFail();
        if (channel.guild_id)
            guild_id = channel.guild_id; // derive guild_id from the channel
    }
    else if (channel_id) {
        channel = channel_id;
        if (!guild_id && channel.guild_id)
            guild_id = channel.guild_id;
    }
    while (channel?.isThread() && channel.parent_id) {
        const parent = await entities_1.Channel.createQueryBuilder("permission_parent")
            .setFindOptions({ where: { id: channel.parent_id }, ...query })
            .getOneOrFail();
        if (channel.type === schemas_1.ChannelType.GUILD_PRIVATE_THREAD) {
            channel.thread_members ??= await entities_1.ThreadMember.find({
                where: { id: channel.id },
                relations: { member: true },
            });
            if (!channel.thread_members.find((m) => (m.user_id ?? m.member?.id) === user_id)) {
                const perms = await getPermission(user_id, guild_id, parent, opts);
                if (!perms.has("MANAGE_THREADS")) {
                    return new Permissions(0);
                }
                else {
                    return perms;
                }
            }
        }
        channel = parent;
    }
    let mfa_enabled = user.mfa_enabled;
    if (guild_id) {
        if (typeof guild_id === "string") {
            guild = await entities_1.Guild.findOneOrFail({
                where: { id: guild_id },
                select: !opts.guild_select
                    ? { id: true, owner_id: true, verification_level: true, mfa_level: true }
                    : util_1.OrmUtils.keysToObject(["id", "owner_id", "verification_level", "mfa_level", ...(opts.guild_select || [])]), // TODO: clean up
                relations: !opts.guild_relations ? undefined : util_1.OrmUtils.keysToObject(opts.guild_relations), // TODO: clean up
            });
        }
        else {
            guild = guild_id;
        }
        if (user.bot && guild?.mfa_level) {
            const app = await entities_1.Application.findOne({
                where: { bot: { id: user.id } },
                relations: { owner: true },
            });
            if (app?.owner) {
                mfa_enabled = app.owner.mfa_enabled;
            }
        }
        if (guild.owner_id === user_id) {
            const ownerPermissions = new Permissions(Permissions.FLAGS.ADMINISTRATOR);
            ownerPermissions.cache = { guild, channel, user_id, user, mfa_enabled };
            return ownerPermissions;
        }
        const preloaded = opts.member;
        const hydrated = preloaded instanceof entities_1.Member &&
            preloaded.id === user_id &&
            preloaded.guild_id === guild.id &&
            preloaded.index !== undefined &&
            typeof preloaded.flags === "number" &&
            (preloaded.communication_disabled_until === null || preloaded.communication_disabled_until instanceof Date) &&
            Array.isArray(preloaded.roles) &&
            preloaded.roles.every((role) => role.guild_id === guild.id && typeof role.permissions === "string") &&
            !opts.member_relations?.length;
        member = hydrated
            ? preloaded
            : ((await entities_1.Member.createQueryBuilder("permission_member")
                .setFindOptions({
                where: { guild_id: guild.id, id: user_id },
                relations: util_1.OrmUtils.keysToObject(["roles", ...(opts.member_relations || [])]),
            })
                .getOne()) ?? undefined);
        if (!member) {
            if (!(await entities_1.Guild.existsBy({ id: guild.id, features: (0, typeorm_1.ArrayContains)(["DISCOVERABLE"]) })))
                throw new typeorm_1.EntityNotFoundError(entities_1.Member, { guild_id: guild.id, id: user_id });
            lurkerRoles = await entities_1.Role.find({ where: { id: guild.id, guild_id: guild.id } });
        }
    }
    let recipient_ids = channel?.recipients?.map((x) => x.user_id);
    if (!recipient_ids?.length)
        recipient_ids = undefined;
    // TODO: remove guild.roles and convert recipient_ids to recipients
    const permission = Permissions.finalPermission({
        user: {
            id: user_id,
            roles: (member?.roles ?? lurkerRoles ?? []).map((x) => x.id),
            communication_disabled_until: member?.communication_disabled_until ?? null,
            flags: user.flags,
        },
        guild: {
            id: guild?.id || "",
            owner_id: guild?.owner_id || "",
            roles: member?.roles ?? lurkerRoles ?? [],
        },
        channel: {
            overwrites: channel?.permission_overwrites,
            owner_id: channel?.owner_id,
            recipient_ids,
        },
    });
    const quarantined = guild?.owner_id !== user_id && ((member?.flags ?? 0) & Permissions.AUTOMOD_QUARANTINE_MEMBER_FLAGS) !== 0;
    const mask = lurkerRoles ? Permissions.FLAGS.VIEW_CHANNEL | Permissions.FLAGS.READ_MESSAGE_HISTORY : quarantined ? Permissions.QUARANTINED_MASK.bitfield : undefined;
    const obj = new Permissions(mask === undefined ? permission : permission.bitfield & mask);
    // pass cache to permission for possible future getPermission calls
    obj.cache = { guild, member, channel, roles: member?.roles ?? lurkerRoles, user_id, user, mfa_enabled, mask };
    return obj;
}
async function getGuildPermissions(guild_id, user_ids) {
    const result = new Map();
    const guild = user_ids.length ? await entities_1.Guild.findOne({ where: { id: guild_id }, select: { id: true, owner_id: true, verification_level: true, mfa_level: true } }) : null;
    if (!guild)
        return result;
    for (let i = 0; i < user_ids.length; i += 1000) {
        const ids = user_ids.slice(i, i + 1000);
        const [users, members] = await Promise.all([
            entities_1.User.find({ where: { id: (0, typeorm_1.In)(ids) }, select: { id: true, flags: true, mfa_enabled: true, bot: true } }),
            entities_1.Member.find({ where: { guild_id, id: (0, typeorm_1.In)(ids) }, relations: { roles: true } }),
        ]);
        const membersById = new Map(members.map((member) => [member.id, member]));
        await Promise.all(users.map(async (user) => {
            const permission = await getPermission(user.id, guild, undefined, { user, member: membersById.get(user.id) }).catch(() => undefined);
            if (permission)
                result.set(user.id, permission);
        }));
    }
    return result;
}
//# sourceMappingURL=Permissions.js.map