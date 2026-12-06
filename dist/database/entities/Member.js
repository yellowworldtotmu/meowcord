"use strict";
var Member_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.userGuildSettingsEntry = exports.Member = exports.MemberPrivateProjection = void 0;
const tslib_1 = require("tslib");
const IdentityModeration_1 = require("@spacebar/util/util/IdentityModeration");
const UserFieldCaps_1 = require("@spacebar/util/util/UserFieldCaps");
const HTTPError_1 = require("lambert-server/HTTPError");
const typeorm_1 = require("typeorm");
const extensions_1 = require("@spacebar/extensions");
const util_1 = require("@spacebar/util/util");
const schemas_1 = require("@spacebar/schemas");
const ReadyGuildDTO_1 = require("../../util/dtos/ReadyGuildDTO");
const BaseClass_1 = require("./BaseClass");
const Ban_1 = require("./Ban");
const Channel_1 = require("./Channel");
const Guild_1 = require("./Guild");
const Message_1 = require("./Message");
const Role_1 = require("./Role");
const User_1 = require("./User");
const GuildInsights_1 = require("../insights/GuildInsights");
const ScheduledEvents_1 = require("../voice/ScheduledEvents");
const VoiceChannels_1 = require("../voice/VoiceChannels");
exports.MemberPrivateProjection = [
    "id",
    "guild",
    "guild_id",
    "deaf",
    "joined_at",
    "last_message_id",
    "mute",
    "nick",
    "pending",
    "premium_since",
    "roles",
    "settings",
    "user",
    "avatar",
    "banner",
    "bio",
    "theme_colors",
    "pronouns",
    "communication_disabled_until",
    "unusual_dm_activity_until",
    "flags",
];
let Member = Member_1 = class Member extends BaseClass_1.BaseClassWithoutId {
    index;
    id;
    user;
    guild_id;
    guild;
    nick;
    roles;
    joined_at;
    premium_since;
    deaf;
    mute;
    pending;
    source_invite_code;
    join_source_type;
    inviter_id;
    onboarding_responses;
    completed_new_member_actions;
    settings;
    last_message_id;
    /**
    @JoinColumn({ name: "id" })
    @ManyToOne(() => User, {
        onDelete: "DO NOTHING",
    // do not auto-kick force-joined members just because their joiners left the server
    }) **/
    joined_by;
    avatar;
    banner;
    bio;
    theme_colors; // TODO: Separate `User` and `UserProfile` models
    pronouns;
    communication_disabled_until;
    unusual_dm_activity_until;
    // TODO: add this when we have proper read receipts
    // @Column({ type: "jsonb" })
    // read_state: ReadState;
    avatar_decoration_data;
    display_name_styles;
    collectibles;
    profile_collectibles;
    flags = 0;
    validate() {
        if (this.nick) {
            this.nick = this.nick.split("\n").join("");
            this.nick = this.nick.split("\t").join("");
        }
        if (this.nick === "")
            this.nick = undefined;
        if (this.pronouns === "")
            this.pronouns = undefined;
    }
    static async attachRoles(members, known = []) {
        const roles = new Map(known.map((role) => [role.id, role]));
        const byIndex = new Map(members.map((member) => [Number(member.index), (member.roles = [])]));
        const indexes = [...byIndex.keys()];
        for (let start = 0; start < indexes.length; start += 1000) {
            const rows = await Member_1.getRepository()
                .manager.createQueryBuilder()
                .select("member_role.index", "member_index")
                .addSelect("member_role.role_id", "role_id")
                .from("member_roles", "member_role")
                .where("member_role.index IN (:...indexes)", { indexes: indexes.slice(start, start + 1000) })
                .getRawMany();
            for (const { member_index, role_id } of rows) {
                const id = String(role_id);
                byIndex.get(Number(member_index))?.push(roles.get(id) ?? Role_1.Role.create({ id }));
            }
        }
        return members;
    }
    static async IsInGuildOrFail(user_id, guild_id) {
        if (await Member_1.count({
            where: { id: user_id, guild_id },
        }))
            return;
        throw new HTTPError_1.HTTPError("You are not member of this guild", 403);
    }
    static async removeFromGuild(user_id, guild_id) {
        const guild = await Guild_1.Guild.findOneOrFail({
            select: { owner_id: true },
            where: { id: guild_id },
        });
        if (guild.owner_id === user_id)
            throw new Error("The owner cannot be removed from the guild");
        const member = await Member_1.findOneOrFail({
            where: { id: user_id, guild_id },
            relations: { user: true },
        });
        const managedRoles = member.user.bot ? (await Role_1.Role.find({ where: { guild_id, managed: true } })).filter((role) => role.tags?.bot_id === user_id) : [];
        GuildInsights_1.GuildInsights.recordLeave(guild_id, member.joined_at);
        await VoiceChannels_1.VoiceChannels.move(guild_id, user_id, null);
        await Member_1.delete({ id: user_id, guild_id });
        await Promise.all([
            (0, util_1.dropGuildTags)(guild_id, [user_id]).catch(() => undefined),
            Guild_1.Guild.decrement({ id: guild_id }, "member_count", 1),
            ...managedRoles.map(async (role) => {
                await Role_1.Role.delete({ id: role.id });
                await (0, util_1.emitEvent)({
                    event: "GUILD_ROLE_DELETE",
                    guild_id,
                    data: { guild_id, role_id: role.id },
                });
            }),
        ]);
        await Promise.all([
            (0, util_1.emitEvent)({
                event: "GUILD_DELETE",
                data: { id: guild_id },
                user_id,
            }),
            (0, util_1.emitEvent)({
                event: "GUILD_MEMBER_REMOVE",
                data: { guild_id, user: member.user.toPublicUser() },
                guild_id,
            }),
        ]);
    }
    static async addRole(user_id, guild_id, role_id) {
        const [member] = await Promise.all([
            Member_1.findOneOrFail({
                where: { id: user_id, guild_id },
                relations: { user: true, roles: true },
            }),
            Role_1.Role.findOneOrFail({
                where: { id: role_id, guild_id },
                select: { id: true },
            }),
        ]);
        if (!member.roles.some((x) => x.id === role_id))
            member.roles.push(Role_1.Role.create({ id: role_id }));
        await member.save();
        await Promise.all([
            (0, util_1.emitEvent)({
                event: "GUILD_MEMBER_UPDATE",
                data: {
                    ...member.toPublicMember(),
                    guild_id,
                    user: member.user.toPublicUser(),
                    roles: member.roles.map((x) => x.id).filter((id) => id !== guild_id),
                },
                guild_id,
            }),
        ]);
    }
    static async removeRole(user_id, guild_id, role_id) {
        const [member] = await Promise.all([
            Member_1.findOneOrFail({
                where: { id: user_id, guild_id },
                relations: { user: true, roles: true },
            }),
            Role_1.Role.findOneOrFail({ where: { id: role_id, guild_id } }),
        ]);
        member.roles = member.roles.filter((x) => x.id !== role_id);
        await member.save();
        await Promise.all([
            (0, util_1.emitEvent)({
                event: "GUILD_MEMBER_UPDATE",
                data: {
                    ...member.toPublicMember(),
                    guild_id,
                    user: member.user.toPublicUser(),
                    roles: member.roles.map((x) => x.id).filter((id) => id !== guild_id),
                },
                guild_id,
            }),
        ]);
    }
    static async changeNickname(user_id, guild_id, nickname) {
        (0, UserFieldCaps_1.assertMaxLength)("nick", nickname, UserFieldCaps_1.UserFieldCaps.nick);
        (0, IdentityModeration_1.assertIdentityNameAllowed)(nickname, "nick", { user_id, guild_id });
        const member = await Member_1.findOneOrFail({
            where: {
                id: user_id,
                guild_id,
            },
            relations: { user: true, roles: true },
        });
        // @ts-expect-error Member nickname is nullable
        member.nick = nickname || null;
        await Promise.all([
            member.save(),
            (0, util_1.emitEvent)({
                event: "GUILD_MEMBER_UPDATE",
                data: {
                    ...member.toPublicMember(),
                    guild_id,
                    user: member.user.toPublicUser(),
                    roles: member.roles.map((x) => x.id).filter((id) => id !== guild_id),
                },
                guild_id,
            }),
        ]);
    }
    static async addToGuild(user_id, guild_id, isRegistration = false, source) {
        const totalSw = extensions_1.Stopwatch.startNew();
        const incSw = extensions_1.Stopwatch.startNew();
        const logTrace = (...data) => {
            if (process.env.LOG_VERBOSE_TRACES !== "true")
                return;
            console.log("[Member.addToGuild]", ...data, `[${totalSw.elapsed().toString()} (+${incSw.getElapsedAndReset().totalMilliseconds}ms)]`);
        };
        if (!isRegistration) {
            const isBanned = Ban_1.Ban.exists({ where: { guild_id, user_id } });
            const isMember = Member_1.exists({ where: { id: user_id, guild_id } });
            if (await isBanned)
                throw util_1.DiscordApiErrors.USER_BANNED;
            logTrace("Check bans");
            if (await isMember)
                throw new HTTPError_1.HTTPError("You are already a member of this guild", 400);
            logTrace("Check existing membership");
            const { maxGuilds } = util_1.Config.get().limits.user;
            const guild_count = await Member_1.count({ where: { id: user_id } });
            if (guild_count >= maxGuilds) {
                throw new HTTPError_1.HTTPError(`You are at the ${maxGuilds} guild limit.`, 403);
            }
            logTrace("Enforce max guilds");
        }
        const guild = await Guild_1.Guild.findOneOrFail({
            where: {
                id: guild_id,
            },
            relations: Object.fromEntries(Guild_1.PublicGuildRelations.map((i) => [i, true])), //TODO: clean up
            relationLoadStrategy: "query",
        });
        const channelPositionsGuild = await Guild_1.Guild.findOneOrFail({
            where: { id: guild_id },
            select: { channel_ordering: true },
        });
        logTrace("Find guild");
        const newMember = Member_1.create({
            id: user_id,
            guild_id,
            nick: undefined,
            joined_at: new Date(),
            deaf: false,
            mute: false,
            pending: source?.pending ??
                (!!guild.features.includes("MEMBER_VERIFICATION_GATE_ENABLED") && !!guild.member_verification?.form_fields?.length && guild.owner_id !== user_id),
            bio: "",
            source_invite_code: source?.source_invite_code ?? null,
            join_source_type: source?.join_source_type ?? null,
            inviter_id: source?.inviter_id ?? null,
            roles: [Role_1.Role.create({ id: guild_id })], // @everyone role
            // read_state: {},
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
            // Member.save is needed because else the roles relations wouldn't be updated
        });
        let memberCount = 0;
        let memberPreview = [];
        if (!isRegistration) {
            for await (const channel of guild.channels) {
                channel.position = await Channel_1.Channel.calculatePosition(channel.id, guild_id, channelPositionsGuild);
            }
            logTrace("Reorder channels");
            memberCount = isRegistration ? 0 : await Member_1.count({ where: { guild_id } });
            logTrace("Get member count");
            memberPreview = (await Member_1.find({
                where: {
                    guild_id,
                    user: {
                        id: (0, typeorm_1.Not)(user_id),
                        sessions: {
                            status: (0, typeorm_1.Not)("invisible"), // lol typescript?
                        },
                    },
                },
                relations: { user: true, roles: true },
                take: 10,
            })).map((member) => member.toPublicMember());
            logTrace("Calculate member preview");
        }
        const user = await User_1.User.getPublicUser(user_id);
        logTrace("Get user");
        const scheduledEvents = isRegistration ? [] : await ScheduledEvents_1.ScheduledEvents.forGuilds([guild_id]);
        const scheduledEventCounts = await ScheduledEvents_1.ScheduledEvents.userCounts(scheduledEvents.map((e) => e.id));
        await newMember.save();
        GuildInsights_1.GuildInsights.recordJoin(guild_id, source);
        await Promise.all([
            Guild_1.Guild.increment({ id: guild_id }, "member_count", 1),
            (0, util_1.emitEvent)({
                event: "GUILD_MEMBER_ADD",
                data: {
                    ...newMember.toPublicMember(),
                    user: user,
                    guild_id,
                },
                guild_id,
                origin: "util/entities/Member.ts:377/addToGuild(user_id, guild_id)",
            }),
            isRegistration
                ? null
                : (0, util_1.emitEvent)({
                    event: "GUILD_CREATE",
                    data: {
                        ...new ReadyGuildDTO_1.ReadyGuildDTO(guild).toJSON(),
                        members: [...memberPreview, { ...newMember.toPublicMember(), user }],
                        member_count: memberCount + 1,
                        guild_hashes: {},
                        guild_scheduled_events: scheduledEvents.map((e) => e.toJSON(scheduledEventCounts.get(e.id) ?? 0)),
                        joined_at: newMember.joined_at,
                        presences: [],
                        stage_instances: [],
                        threads: [],
                        embedded_activities: [],
                        voice_states: guild.voice_states.map((x) => x.toPublicVoiceState()),
                    },
                    user_id,
                }),
        ]);
        logTrace("Save member info");
        const welcomeChannelId = guild.system_channel_id;
        const suppressJoinNotifications = ((guild.system_channel_flags ?? 0) & 1) !== 0;
        if (welcomeChannelId && !suppressJoinNotifications && user_id !== guild.owner_id && (await Channel_1.Channel.exists({ where: { id: welcomeChannelId } }))) {
            const message = Message_1.Message.create({
                type: 7,
                guild_id: guild.id,
                channel_id: welcomeChannelId,
                author: user,
                timestamp: new Date(),
                reactions: [],
                attachments: [],
                embeds: [],
                sticker_items: [],
                edited_timestamp: undefined,
                mentions: [],
                mention_channels: [],
                mention_roles: [],
                mention_everyone: false,
            });
            await Promise.all([
                message.insert(),
                (0, util_1.emitEvent)({
                    event: "MESSAGE_CREATE",
                    channel_id: message.channel_id,
                    data: message.toJSON(),
                }),
                Channel_1.Channel.advanceLastMessage(welcomeChannelId, message.id),
            ]);
            logTrace("Send welcome message");
        }
    }
    static advanceLastMessage(id, guild_id, message_id, manager = Member_1.getRepository().manager) {
        return manager
            .createQueryBuilder()
            .update(Member_1)
            .set({ last_message_id: message_id })
            .where("id = :id AND guild_id = :guild_id AND (last_message_id IS NULL OR last_message_id < :message_id)", { id, guild_id, message_id })
            .execute();
    }
    toPublicMember() {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const member = {};
        schemas_1.PublicMemberProjection.forEach((x) => {
            member[x] = this[x];
        });
        if (this.roles)
            member.roles = this.roles.map((x) => x.id);
        if (this.user)
            member.user = this.user.toPublicUser();
        return member;
    }
    static async updateGuildSettings(user_id, guild_id, body) {
        const settings = await Member_1.getRepository().manager.transaction(async (manager) => {
            const member = guild_id
                ? await manager.findOneOrFail(Member_1, {
                    where: { id: user_id, guild_id },
                    select: { settings: true, index: true },
                    lock: { mode: "pessimistic_write" },
                })
                : null;
            const current = member
                ? member.settings
                : (await manager.findOne(User_1.User, {
                    where: { id: user_id },
                    select: { id: true, private_channel_settings: true },
                    lock: { mode: "pessimistic_write" },
                }))?.private_channel_settings;
            const next = { ...schemas_1.DefaultUserGuildSettings, ...(current ?? {}) };
            const { channel_overrides, ...rest } = body;
            Object.assign(next, rest);
            if (channel_overrides) {
                next.channel_overrides = { ...(next.channel_overrides ?? {}) };
                for (const [channel_id, override] of Object.entries(channel_overrides))
                    next.channel_overrides[channel_id] = Object.assign({
                        message_notifications: 3,
                        mute_config: null,
                        muted: false,
                        collapsed: false,
                        flags: 0,
                    }, next.channel_overrides[channel_id], override, { channel_id });
            }
            next.version = (next.version ?? 0) + 1;
            next.guild_id = guild_id;
            if (member)
                await manager.update(Member_1, { index: member.index }, { settings: next });
            else
                await manager.update(User_1.User, { id: user_id }, { private_channel_settings: next });
            return next;
        });
        const guild = guild_id
            ? await Guild_1.Guild.findOne({
                where: { id: guild_id },
                select: { id: true, default_message_notifications: true },
            })
            : null;
        const entry = (0, exports.userGuildSettingsEntry)(settings, guild_id, guild?.default_message_notifications);
        await (0, util_1.emitEvent)({ event: "USER_GUILD_SETTINGS_UPDATE", user_id, data: entry });
        return entry;
    }
    toSupplementalMember() {
        return {
            member: {
                ...this.toPublicMember(),
                roles: (this.roles ?? []).map((r) => r.id).filter((id) => id !== this.guild_id),
            },
            source_invite_code: this.source_invite_code ?? null,
            join_source_type: this.join_source_type ?? 0,
            inviter_id: this.inviter_id ?? null,
            integration_type: null,
        };
    }
};
exports.Member = Member;
tslib_1.__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)(),
    tslib_1.__metadata("design:type", String)
], Member.prototype, "index", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)(),
    tslib_1.__metadata("design:type", String)
], Member.prototype, "id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.JoinColumn)({ name: "id", foreignKeyConstraintName: "FK_member_user_id" }),
    (0, typeorm_1.ManyToOne)(() => User_1.User, {
        onDelete: "CASCADE",
    }),
    tslib_1.__metadata("design:type", User_1.User)
], Member.prototype, "user", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)(),
    (0, typeorm_1.Index)("IDX_members_guild_id"),
    tslib_1.__metadata("design:type", String)
], Member.prototype, "guild_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.JoinColumn)({ name: "guild_id", foreignKeyConstraintName: "FK_member_guild_id" }),
    (0, typeorm_1.ManyToOne)(() => Guild_1.Guild, {
        onDelete: "CASCADE",
    }),
    tslib_1.__metadata("design:type", Guild_1.Guild)
], Member.prototype, "guild", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    tslib_1.__metadata("design:type", String)
], Member.prototype, "nick", void 0);
tslib_1.__decorate([
    (0, typeorm_1.JoinTable)({
        name: "member_roles",
        joinColumn: {
            name: "index",
            referencedColumnName: "index",
            foreignKeyConstraintName: "FK_member_role_member_index",
        },
        inverseJoinColumn: {
            name: "role_id",
            referencedColumnName: "id",
            foreignKeyConstraintName: "FK_member_role_role_id",
        },
    }),
    (0, typeorm_1.ManyToMany)(() => Role_1.Role, { cascade: true }),
    tslib_1.__metadata("design:type", Array)
], Member.prototype, "roles", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)(),
    tslib_1.__metadata("design:type", Date)
], Member.prototype, "joined_at", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "bigint", nullable: true }),
    tslib_1.__metadata("design:type", Number)
], Member.prototype, "premium_since", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)(),
    tslib_1.__metadata("design:type", Boolean)
], Member.prototype, "deaf", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)(),
    tslib_1.__metadata("design:type", Boolean)
], Member.prototype, "mute", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)(),
    tslib_1.__metadata("design:type", Boolean)
], Member.prototype, "pending", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: String, nullable: true }),
    tslib_1.__metadata("design:type", Object)
], Member.prototype, "source_invite_code", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: Number, nullable: true }),
    tslib_1.__metadata("design:type", Object)
], Member.prototype, "join_source_type", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "bigint", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], Member.prototype, "inviter_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "jsonb", nullable: true, select: false }),
    tslib_1.__metadata("design:type", Object)
], Member.prototype, "onboarding_responses", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "jsonb", nullable: true, select: false }),
    tslib_1.__metadata("design:type", Object)
], Member.prototype, "completed_new_member_actions", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "jsonb", select: false }),
    tslib_1.__metadata("design:type", Object)
], Member.prototype, "settings", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "int8", nullable: true }),
    tslib_1.__metadata("design:type", String)
], Member.prototype, "last_message_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    tslib_1.__metadata("design:type", String)
], Member.prototype, "joined_by", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    tslib_1.__metadata("design:type", String)
], Member.prototype, "avatar", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    tslib_1.__metadata("design:type", String)
], Member.prototype, "banner", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)(),
    tslib_1.__metadata("design:type", String)
], Member.prototype, "bio", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true, type: "int4", array: true }),
    tslib_1.__metadata("design:type", Array)
], Member.prototype, "theme_colors", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    tslib_1.__metadata("design:type", String)
], Member.prototype, "pronouns", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true, type: Date }),
    tslib_1.__metadata("design:type", Object)
], Member.prototype, "communication_disabled_until", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "timestamptz", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], Member.prototype, "unusual_dm_activity_until", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "jsonb", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], Member.prototype, "avatar_decoration_data", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "jsonb", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], Member.prototype, "display_name_styles", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "jsonb", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], Member.prototype, "collectibles", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "jsonb", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], Member.prototype, "profile_collectibles", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "int", default: 0 }),
    tslib_1.__metadata("design:type", Number)
], Member.prototype, "flags", void 0);
tslib_1.__decorate([
    (0, typeorm_1.BeforeUpdate)(),
    (0, typeorm_1.BeforeInsert)(),
    tslib_1.__metadata("design:type", Function),
    tslib_1.__metadata("design:paramtypes", []),
    tslib_1.__metadata("design:returntype", void 0)
], Member.prototype, "validate", null);
exports.Member = Member = Member_1 = tslib_1.__decorate([
    (0, typeorm_1.Entity)({
        name: "members",
    }),
    (0, typeorm_1.Index)(["id", "guild_id"], { unique: true })
], Member);
const userGuildSettingsEntry = (settings, guild_id = settings.guild_id, guild_default_level) => {
    const entry = { ...schemas_1.DefaultUserGuildSettings, ...settings, guild_id };
    return {
        ...entry,
        message_notifications: guild_id && entry.message_notifications === 3 ? (guild_default_level ?? 1) : entry.message_notifications,
        channel_overrides: Object.entries(settings.channel_overrides ?? {}).map(([channel_id, override]) => ({ ...override, channel_id })),
    };
};
exports.userGuildSettingsEntry = userGuildSettingsEntry;
//# sourceMappingURL=Member.js.map