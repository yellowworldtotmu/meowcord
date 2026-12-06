"use strict";
var Channel_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.Channel = void 0;
const tslib_1 = require("tslib");
const HTTPError_1 = require("lambert-server/HTTPError");
const typeorm_1 = require("typeorm");
const dtos_1 = require("../../util/dtos");
const util_1 = require("@spacebar/util/util");
const BaseClass_1 = require("./BaseClass");
const Guild_1 = require("./Guild");
const Invite_1 = require("./Invite");
const Message_1 = require("./Message");
const Tag_1 = require("./Tag");
const ReadState_1 = require("./ReadState");
const Recipient_1 = require("./Recipient");
const User_1 = require("./User");
const VoiceState_1 = require("./VoiceState");
const Webhook_1 = require("./Webhook");
const Member_1 = require("./Member");
const schemas_1 = require("@spacebar/schemas");
const ThreadMember_1 = require("./ThreadMember");
const VoiceChannels_1 = require("../voice/VoiceChannels");
const extensions_1 = require("@spacebar/extensions");
let Channel = Channel_1 = class Channel extends BaseClass_1.BaseClass {
    created_at;
    name;
    version;
    icon;
    type;
    recipients;
    thread_members;
    last_message_id;
    guild_id;
    guild;
    parent_id;
    parent;
    // for group DMs and owned custom channel types
    owner_id;
    owner;
    last_pin_timestamp; // ISO8601
    default_auto_archive_duration;
    permission_overwrites;
    video_quality_mode;
    bitrate;
    user_limit;
    nsfw = false;
    rate_limit_per_user;
    topic;
    invites;
    retention_policy_id;
    messages;
    voice_states;
    read_states;
    webhooks;
    flags = 0;
    federated_instance;
    default_thread_rate_limit_per_user = 0;
    thread_metadata;
    member_count;
    message_count;
    total_message_sent;
    available_tags;
    applied_tags;
    status;
    e2ee_enabled_at;
    default_reaction_emoji;
    default_sort_order;
    default_forum_layout;
    default_tag_setting;
    /** Must be calculated Channel.calculatePosition */
    position;
    static normalizeName(type, name, ircLikeCategories = false) {
        void type;
        void ircLikeCategories;
        return name.trim();
    }
    // TODO: DM channel
    static async createChannel(channel, user_id = "0", opts) {
        if (!opts?.skipPermissionCheck) {
            // Always check if user has permission first
            const permissions = await (0, util_1.getPermission)(user_id, channel.guild_id);
            permissions.hasThrow("MANAGE_CHANNELS");
        }
        const guild = await (opts?.manager?.getRepository(Guild_1.Guild) ?? Guild_1.Guild.getRepository()).findOneOrFail({
            where: { id: channel.guild_id },
            select: {
                features: !opts?.skipNameChecks,
                channel_ordering: true,
                id: true,
            },
        });
        if (!opts?.skipNameChecks) {
            if (!guild.features.includes("ALLOW_INVALID_CHANNEL_NAMES") && channel.name) {
                for (const character of util_1.InvisibleCharacters)
                    channel.name = channel.name.replaceAll(character, "");
                channel.name = Channel_1.normalizeName(channel.type ?? schemas_1.ChannelType.GUILD_TEXT, channel.name, guild.features.includes("IRC_LIKE_CATEGORY_NAMES"));
            }
            if (!guild.features.includes("ALLOW_UNNAMED_CHANNELS") && !channel.name)
                throw (0, util_1.FieldErrors)({
                    name: { code: "BASE_TYPE_REQUIRED", message: "This field is required" },
                });
        }
        switch (channel.type) {
            case schemas_1.ChannelType.GUILD_TEXT:
            case schemas_1.ChannelType.GUILD_FORUM:
            case schemas_1.ChannelType.GUILD_MEDIA:
            case schemas_1.ChannelType.GUILD_NEWS:
            case schemas_1.ChannelType.GUILD_VOICE:
            case schemas_1.ChannelType.GUILD_STAGE_VOICE:
            case schemas_1.ChannelType.GUILD_DIRECTORY:
                if (channel.type === schemas_1.ChannelType.GUILD_VOICE || channel.type === schemas_1.ChannelType.GUILD_STAGE_VOICE) {
                    channel.bitrate ??= 64000;
                    channel.user_limit ??= 0;
                }
                if (channel.parent_id && !opts?.skipExistsCheck) {
                    const exists = await (opts?.manager?.getRepository(Channel_1) ?? Channel_1.getRepository()).findOne({
                        where: { id: channel.parent_id },
                    });
                    if (!exists || exists.type !== schemas_1.ChannelType.GUILD_CATEGORY)
                        throw new HTTPError_1.HTTPError("Parent id channel doesn't exist", 400);
                    if (exists.guild_id !== channel.guild_id)
                        throw new HTTPError_1.HTTPError("The category channel needs to be in the guild");
                }
                break;
            case schemas_1.ChannelType.GUILD_CATEGORY:
            case schemas_1.ChannelType.UNHANDLED:
                channel.parent_id = null;
                break;
            case schemas_1.ChannelType.DM:
            case schemas_1.ChannelType.GROUP_DM:
                throw new HTTPError_1.HTTPError("You can't create a dm channel in a guild");
            default:
                throw util_1.DiscordApiErrors.CANNOT_EXECUTE_ON_THIS_CHANNEL_TYPE;
        }
        if (!channel.permission_overwrites)
            channel.permission_overwrites = [];
        // TODO: eagerly auto generate position of all guild channels
        const position = channel.type === schemas_1.ChannelType.UNHANDLED ? 0 : (channel.position ?? guild.channel_ordering?.length ?? 0);
        channel = {
            ...channel,
            ...(!opts?.keepId && { id: util_1.Snowflake.generate() }),
            created_at: new Date(),
            position,
            // from #876 (threads): shouldnt these be undefined?
            // message_count: 0,
            // member_count: 0,
            // total_message_sent: 0,
        };
        // TODO: figure out why the generic is required here
        const ret = Channel_1.create(channel);
        if (opts?.manager)
            await opts.manager.save(ret);
        else
            await ret.save();
        ret.position = await Guild_1.Guild.insertChannelInOrder(guild.id, ret.id, position, guild, opts?.manager);
        if (!opts?.skipEventEmit)
            await (0, util_1.emitEvent)({
                event: "CHANNEL_CREATE",
                data: ret.toJSON(),
                guild_id: channel.guild_id,
            });
        return ret;
    }
    threadOnly() {
        return this.type === schemas_1.ChannelType.GUILD_FORUM || this.type === schemas_1.ChannelType.GUILD_MEDIA;
    }
    static async ensureDefaultPrivateEncryption(channel, actor_id) {
        if (![schemas_1.ChannelType.DM, schemas_1.ChannelType.GROUP_DM].includes(channel.type) || channel.e2ee_enabled_at || channel.federated_instance)
            return;
        const enabled_at = new Date();
        const result = await Channel_1.update({ id: channel.id, e2ee_enabled_at: (0, typeorm_1.IsNull)() }, { e2ee_enabled_at: enabled_at });
        if (!result.affected) {
            channel.e2ee_enabled_at = (await Channel_1.findOneByOrFail({ id: channel.id })).e2ee_enabled_at;
            return;
        }
        channel.e2ee_enabled_at = enabled_at;
        const recipients = channel.recipients ?? (await Recipient_1.Recipient.find({ where: { channel_id: channel.id } }));
        await Promise.all(recipients.map(({ user_id }) => (0, util_1.emitEvent)({
            event: "CHANNEL_E2EE_UPDATE",
            user_id,
            data: {
                channel_id: channel.id,
                enabled: true,
                enabled_at: enabled_at.toISOString(),
                user_id: actor_id ?? user_id,
            },
        })));
    }
    static async createDMChannel(recipients, creator_user_id, name) {
        recipients = [...new Set(recipients)].filter((x) => x !== creator_user_id);
        // TODO: check config for max number of recipients
        /** if you want to disallow note to self channels, uncomment the conditional below

        const otherRecipientsUsers = await User.find({ where: recipients.map((x) => ({ id: x })) });
        if (otherRecipientsUsers.length !== recipients.length) {
            throw new HTTPError("Recipient/s not found");
        }
        **/
        const type = recipients.length > 1 ? schemas_1.ChannelType.GROUP_DM : schemas_1.ChannelType.DM;
        let channel = null;
        let needsTx = true;
        const channelRecipients = [...recipients, creator_user_id];
        const userRecipients = await Recipient_1.Recipient.find({
            where: { user_id: creator_user_id },
            relations: { channel: { recipients: true } },
        });
        for (const ur of userRecipients) {
            if (!ur.channel.recipients)
                continue;
            const re = ur.channel.recipients.map((r) => r.user_id);
            if (re.length === channelRecipients.length) {
                if (channelRecipients.every((_) => re.includes(_))) {
                    if (channel == null) {
                        channel = ur.channel;
                        if (!ur.closed)
                            needsTx = false;
                        await ur.assign({ closed: false }).save();
                    }
                }
            }
        }
        if (channel == null) {
            name = (0, extensions_1.trimSpecial)(name);
            channel = await Channel_1.create({
                name,
                type,
                owner_id: type === schemas_1.ChannelType.GROUP_DM ? creator_user_id : undefined,
                created_at: new Date(),
                last_message_id: undefined,
                e2ee_enabled_at: new Date(),
                recipients: channelRecipients.map((x) => Recipient_1.Recipient.create({
                    user_id: x,
                    closed: !(type === schemas_1.ChannelType.GROUP_DM || x === creator_user_id),
                })),
                nsfw: false,
            }).save();
        }
        await Channel_1.ensureDefaultPrivateEncryption(channel, creator_user_id);
        const channel_dto = await dtos_1.DmChannelDTO.from(channel);
        if (!needsTx) {
            /*ignored*/
        }
        else if (type === schemas_1.ChannelType.GROUP_DM && channel.recipients) {
            for (const recipient of channel.recipients) {
                await (0, util_1.emitEvent)({
                    event: "CHANNEL_CREATE",
                    data: channel_dto.excludedRecipients([recipient.user_id]),
                    user_id: recipient.user_id,
                });
            }
        }
        else {
            await (0, util_1.emitEvent)({
                event: "CHANNEL_CREATE",
                data: recipients.length ? channel_dto.excludedRecipients([creator_user_id]) : channel_dto,
                user_id: creator_user_id,
            });
        }
        return recipients.length ? channel_dto.excludedRecipients([creator_user_id]) : channel_dto;
    }
    static async removeRecipientFromChannel(channel, user_id, actor_id = user_id, silent = false) {
        await VoiceChannels_1.VoiceChannels.leaveCall(channel.id, user_id);
        await Recipient_1.Recipient.delete({ channel_id: channel.id, user_id: user_id });
        channel.recipients = channel.recipients?.filter((r) => r.user_id !== user_id);
        if (channel.recipients?.length === 0) {
            await Channel_1.deleteChannel(channel);
            await (0, util_1.emitEvent)({
                event: "CHANNEL_DELETE",
                data: await dtos_1.DmChannelDTO.from(channel, [user_id]),
                user_id: user_id,
            });
            return;
        }
        await (0, util_1.emitEvent)({
            event: "CHANNEL_DELETE",
            data: await dtos_1.DmChannelDTO.from(channel, [user_id]),
            user_id: user_id,
        });
        const ownerChanged = channel.owner_id === user_id && !!channel.recipients?.length;
        if (ownerChanged)
            channel.owner_id = channel.recipients[0].user_id;
        await channel.save();
        await (0, util_1.emitEvent)({
            event: "CHANNEL_RECIPIENT_REMOVE",
            data: {
                channel_id: channel.id,
                user: (await User_1.User.findOneOrFail({
                    where: { id: user_id },
                    select: Object.fromEntries(schemas_1.PublicUserProjection.map((i) => [i, true])),
                })).toPublicUser(),
            },
            channel_id: channel.id,
        });
        if (ownerChanged)
            await Channel_1.emitPrivateChannelUpdate(channel);
        if (channel.type === schemas_1.ChannelType.GROUP_DM && !silent)
            await Channel_1.sendSystemMessage(channel, actor_id, schemas_1.MessageType.RECIPIENT_REMOVE, {
                mention_ids: [user_id],
            });
    }
    static async emitPrivateChannelUpdate(channel) {
        const dto = await dtos_1.DmChannelDTO.from(channel);
        await Promise.all((channel.recipients ?? []).map((recipient) => (0, util_1.emitEvent)({
            event: "CHANNEL_UPDATE",
            data: dto.excludedRecipients([recipient.user_id]),
            user_id: recipient.user_id,
        })));
    }
    static advanceLastMessage(id, message_id, manager = Channel_1.getRepository().manager) {
        return manager
            .createQueryBuilder()
            .update(Channel_1)
            .set({ last_message_id: message_id })
            .where("id = :id AND (last_message_id IS NULL OR last_message_id < :message_id)", { id, message_id })
            .execute();
    }
    static async sendSystemMessage(channel, author_id, type, opts = {}) {
        const [author, mentions] = await Promise.all([
            User_1.User.findOneOrFail({
                where: { id: author_id },
                select: Object.fromEntries(schemas_1.PublicUserProjection.map((i) => [i, true])),
            }),
            opts.mention_ids?.length
                ? User_1.User.find({
                    where: opts.mention_ids.map((id) => ({ id })),
                    select: Object.fromEntries(schemas_1.PublicUserProjection.map((i) => [i, true])),
                })
                : Promise.resolve([]),
        ]);
        const message = Message_1.Message.create({
            channel_id: channel.id,
            guild_id: channel.guild_id ?? undefined,
            author_id,
            author,
            type,
            content: opts.content ?? "",
            mentions,
            mention_roles: [],
            mention_channels: [],
            attachments: [],
            embeds: [],
            reactions: [],
            sticker_items: [],
            timestamp: new Date(),
            pinned: false,
            tts: false,
            mention_everyone: false,
        });
        await message.save();
        channel.last_message_id = message.id;
        await Channel_1.advanceLastMessage(channel.id, message.id);
        await (0, util_1.emitEvent)({
            event: "MESSAGE_CREATE",
            channel_id: channel.id,
            data: message.toJSON(),
        });
        return message;
    }
    static async deleteChannel(channel) {
        const references = ["afk_channel_id", "system_channel_id", "rules_channel_id", "public_updates_channel_id", "widget_channel_id"];
        const guild = channel.guild_id
            ? await Guild_1.Guild.findOneOrFail({
                where: { id: channel.guild_id },
                select: {
                    id: true,
                    channel_ordering: true,
                    afk_channel_id: true,
                    system_channel_id: true,
                    rules_channel_id: true,
                    public_updates_channel_id: true,
                    widget_channel_id: true,
                },
            })
            : null;
        const cleared = Object.fromEntries(references.filter((key) => guild?.[key] === channel.id).map((key) => [key, null]));
        if (guild && Object.keys(cleared).length)
            await Guild_1.Guild.update({ id: guild.id }, cleared);
        // TODO Delete attachments from the CDN for messages in the channel
        await Channel_1.delete({ id: channel.id });
        if (guild) {
            const updatedOrdering = guild.channel_ordering.filter((id) => id != channel.id);
            await Guild_1.Guild.update({ id: guild.id }, { channel_ordering: updatedOrdering });
            if (Object.keys(cleared).length)
                await Guild_1.Guild.emitUpdate(guild.id);
        }
    }
    static async calculatePosition(channel_id, guild_id, guild) {
        if (!guild)
            guild = await Guild_1.Guild.findOneOrFail({
                where: { id: guild_id },
                select: { channel_ordering: true },
            });
        return guild.channel_ordering.findIndex((id) => channel_id == id);
    }
    static async getOrderedChannels(guild_id, guild) {
        if (!guild)
            guild = await Guild_1.Guild.findOneOrFail({
                where: { id: guild_id },
                select: { channel_ordering: true },
            });
        const channels = await Promise.all(guild.channel_ordering.map((id) => Channel_1.findOne({ where: { id } })));
        return channels
            .filter((channel) => channel !== null)
            .reduce((r, v) => {
            v = v;
            v.position = guild.channel_ordering.indexOf(v.id);
            r[v.position] = v;
            return r;
        }, []);
    }
    isDm() {
        return this.type === schemas_1.ChannelType.DM || this.type === schemas_1.ChannelType.GROUP_DM;
    }
    isThread() {
        return this.type === schemas_1.ChannelType.GUILD_NEWS_THREAD || this.type === schemas_1.ChannelType.GUILD_PUBLIC_THREAD || this.type === schemas_1.ChannelType.GUILD_PRIVATE_THREAD;
    }
    isForum() {
        return this.type === schemas_1.ChannelType.GUILD_FORUM || this.type === schemas_1.ChannelType.GUILD_MEDIA;
    }
    isPrivateThread() {
        return this.type === schemas_1.ChannelType.GUILD_PRIVATE_THREAD;
    }
    isPublicThread() {
        return this.type === schemas_1.ChannelType.GUILD_NEWS_THREAD || this.type === schemas_1.ChannelType.GUILD_PUBLIC_THREAD;
    }
    // Does the channel support sending messages ( eg categories do not )
    isWritable() {
        const disallowedChannelTypes = [schemas_1.ChannelType.GUILD_CATEGORY, schemas_1.ChannelType.GUILD_FORUM, schemas_1.ChannelType.GUILD_MEDIA, schemas_1.ChannelType.GUILD_DIRECTORY];
        return disallowedChannelTypes.indexOf(this.type) == -1;
    }
    async getUserPermissions(opts) {
        if (this.isDm())
            return this.owner_id == (opts.user_id ?? opts.user?.id) ? util_1.Permissions.ALL : util_1.Permissions.DEFAULT_DM_PERMISSIONS;
        let guild = opts.guild;
        if (!guild) {
            if (this.guild)
                guild = this.guild;
            else if (this.guild_id)
                guild = await Guild_1.Guild.findOneOrFail({ where: { id: this.guild_id } });
            else {
                console.error("Channel.getUserPermissions: called without guild for non-DM channel.");
                return util_1.Permissions.NONE;
            }
        }
        // check if we can resolve here to short-circuit possibly calling the database unnecessarily
        // TODO: do we want to have an instance-wide opt out of this behavior? It would just be an extra if statement here
        const ownerId = guild?.owner?.id ?? guild?.owner_id;
        if (opts.user_id && ownerId === opts.user_id)
            return util_1.Permissions.ALL;
        if (opts.user?.id && ownerId === opts.user?.id)
            return util_1.Permissions.ALL;
        if (opts.member?.id && ownerId === opts.member?.id)
            return util_1.Permissions.ALL;
        let member = opts.member;
        if (!member) {
            if (opts.user)
                member = await Member_1.Member.findOneOrFail({
                    where: { guild_id: guild.id, id: opts.user.id },
                    relations: { roles: true },
                });
            else if (opts.user_id)
                member = await Member_1.Member.findOneOrFail({
                    where: { guild_id: guild.id, id: opts.user_id },
                    relations: { roles: true },
                });
            else {
                console.error("Channel.getUserPermissions: called without user or member for non-DM channel.");
                return util_1.Permissions.NONE;
            }
        }
        const roles = (member.roles ||
            (await Member_1.Member.findOneOrFail({
                where: { guild_id: guild.id, index: member.index },
                relations: { roles: true },
                select: {
                    roles: {
                        id: true,
                        permissions: true,
                        position: true,
                    },
                },
                loadEagerRelations: false,
            })).roles).sort((a, b) => a.position - b.position); // ascending by position
        return util_1.Permissions.finalPermission({
            user: {
                ...member,
                roles: roles.map((r) => r.id),
                flags: member.user?.flags ?? (await User_1.User.findOneOrFail({ where: { id: member.id }, select: { flags: true } })).flags,
            },
            guild: { id: guild.id, owner_id: guild.owner_id, roles }, // We don't care about including *all* guild roles, as not all of them are relevant...
            channel: this,
        });
    }
    // TODO: should we throw for missing args?
    async canViewChannel(opts) {
        if (this.isDm())
            return await this.canViewDmChannel(opts.user_id, opts.user);
        const userPerms = await this.getUserPermissions(opts);
        return userPerms.has("VIEW_CHANNEL");
    }
    async canViewDmChannel(user_id, user) {
        const userId = user_id ?? user?.id;
        if (!userId) {
            console.error("Channel.canViewChannel: called without user for DM channel.");
            return false;
        }
        if (!user)
            return false;
        if (this.recipients)
            return this.recipients.some((r) => r.user_id === user.id && !r.closed);
        else {
            // we dont have recipients on hand
            const recipient = await Recipient_1.Recipient.findOne({
                where: { channel_id: this.id, user_id: user.id },
            });
            return recipient == null ? false : !recipient.closed;
        }
    }
    toJSON() {
        return {
            ...this,
            last_pin_timestamp: this.last_pin_timestamp?.toISOString(),
            guild_id: this.guild_id ?? undefined,
            recipients: undefined, //this.recipients?.map(x=>x.user.toPublicUser()), // TODO: fix me
            owner: undefined, // TODO: fix me - this is thread owner
            // these fields are not returned depending on the type of channel
            bitrate: this.bitrate || undefined,
            user_limit: this.user_limit ?? undefined,
            rate_limit_per_user: this.rate_limit_per_user || undefined,
            owner_id: this.owner_id || undefined,
            ...(this.isThread() && this.thread_members
                ? {
                    member_ids_preview: this.thread_members.slice(0, 10).map((m) => m.user_id ?? m.member?.id),
                }
                : {}),
            default_auto_archive_duration: this.default_auto_archive_duration ?? undefined,
            retention_policy_id: undefined,
            thread_metadata: this.thread_metadata
                ? {
                    ...this.thread_metadata,
                    archive_timestamp: new Date(this.thread_metadata.archive_timestamp).toISOString().replace("Z", "+00:00"),
                    create_timestamp: new Date(this.thread_metadata.create_timestamp).toISOString().replace("Z", "+00:00"),
                }
                : undefined,
            member_count: this.member_count ?? undefined,
            message_count: this.message_count ?? undefined,
            total_message_sent: this.total_message_sent ?? undefined,
            applied_tags: this.isThread() ? (this.applied_tags ?? []) : undefined,
            permission_overwrites: this.isThread() ? undefined : this.permission_overwrites,
            available_tags: this.isForum() ? [...(this.available_tags ?? [])].sort((a, b) => a.position - b.position || (BigInt(a.id) < BigInt(b.id) ? -1 : 1)) : undefined,
            default_reaction_emoji: this.isForum() ? (this.default_reaction_emoji ?? null) : undefined,
            default_sort_order: this.isForum() ? (this.default_sort_order ?? null) : undefined,
            default_forum_layout: this.isForum() ? (this.default_forum_layout ?? 0) : undefined,
            default_tag_setting: this.isForum() ? (this.default_tag_setting ?? "match_some") : undefined,
            default_thread_rate_limit_per_user: this.isForum() || this.type === schemas_1.ChannelType.GUILD_TEXT ? (this.default_thread_rate_limit_per_user ?? 0) : undefined,
        };
    }
    toWebhookChannel() {
        return {
            id: this.id,
            name: this.name ?? "Unnamed webhook?",
        };
    }
};
exports.Channel = Channel;
tslib_1.__decorate([
    (0, typeorm_1.Column)(),
    tslib_1.__metadata("design:type", Date)
], Channel.prototype, "created_at", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    tslib_1.__metadata("design:type", String)
], Channel.prototype, "name", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "bigint", default: 0 }),
    tslib_1.__metadata("design:type", String)
], Channel.prototype, "version", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "text", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], Channel.prototype, "icon", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "int" }),
    tslib_1.__metadata("design:type", Number)
], Channel.prototype, "type", void 0);
tslib_1.__decorate([
    (0, typeorm_1.OneToMany)(() => Recipient_1.Recipient, (recipient) => recipient.channel, {
        cascade: true,
        orphanedRowAction: "delete",
    }),
    tslib_1.__metadata("design:type", Array)
], Channel.prototype, "recipients", void 0);
tslib_1.__decorate([
    (0, typeorm_1.OneToMany)(() => ThreadMember_1.ThreadMember, (member) => member.channel, {
        cascade: true,
        orphanedRowAction: "delete",
    }),
    tslib_1.__metadata("design:type", Array)
], Channel.prototype, "thread_members", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "int8", nullable: true }),
    tslib_1.__metadata("design:type", String)
], Channel.prototype, "last_message_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    (0, typeorm_1.Index)("IDX_channels_guild_id"),
    tslib_1.__metadata("design:type", String)
], Channel.prototype, "guild_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.JoinColumn)({ name: "guild_id", foreignKeyConstraintName: "FK_channel_guild_id" }),
    (0, typeorm_1.ManyToOne)(() => Guild_1.Guild, (guild) => guild.channels, {
        onDelete: "CASCADE",
        nullable: true,
    }),
    tslib_1.__metadata("design:type", Guild_1.Guild)
], Channel.prototype, "guild", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    (0, typeorm_1.Index)("IDX_channels_parent_id"),
    tslib_1.__metadata("design:type", Object)
], Channel.prototype, "parent_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.JoinColumn)({ name: "parent_id", foreignKeyConstraintName: "FK_channel_parent_id" }),
    (0, typeorm_1.ManyToOne)(() => Channel_1, { onDelete: "CASCADE" }),
    tslib_1.__metadata("design:type", Channel_1)
], Channel.prototype, "parent", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    tslib_1.__metadata("design:type", String)
], Channel.prototype, "owner_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.JoinColumn)({ name: "owner_id", foreignKeyConstraintName: "FK_channel_owner_id" }),
    (0, typeorm_1.ManyToOne)(() => User_1.User),
    tslib_1.__metadata("design:type", User_1.User)
], Channel.prototype, "owner", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true, type: "timestamp with time zone" }),
    tslib_1.__metadata("design:type", Object)
], Channel.prototype, "last_pin_timestamp", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "int", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], Channel.prototype, "default_auto_archive_duration", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "jsonb", nullable: true }),
    tslib_1.__metadata("design:type", Array)
], Channel.prototype, "permission_overwrites", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    tslib_1.__metadata("design:type", Number)
], Channel.prototype, "video_quality_mode", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    tslib_1.__metadata("design:type", Number)
], Channel.prototype, "bitrate", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    tslib_1.__metadata("design:type", Number)
], Channel.prototype, "user_limit", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)(),
    tslib_1.__metadata("design:type", Boolean)
], Channel.prototype, "nsfw", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    tslib_1.__metadata("design:type", Number)
], Channel.prototype, "rate_limit_per_user", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "varchar", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], Channel.prototype, "topic", void 0);
tslib_1.__decorate([
    (0, typeorm_1.OneToMany)(() => Invite_1.Invite, (invite) => invite.channel, {
        cascade: true,
        orphanedRowAction: "delete",
    }),
    tslib_1.__metadata("design:type", Array)
], Channel.prototype, "invites", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    tslib_1.__metadata("design:type", String)
], Channel.prototype, "retention_policy_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.OneToMany)(() => Message_1.Message, (message) => message.channel, {
        cascade: true,
        orphanedRowAction: "delete",
    }),
    tslib_1.__metadata("design:type", Array)
], Channel.prototype, "messages", void 0);
tslib_1.__decorate([
    (0, typeorm_1.OneToMany)(() => VoiceState_1.VoiceState, (voice_state) => voice_state.channel, {
        cascade: true,
        orphanedRowAction: "delete",
    }),
    tslib_1.__metadata("design:type", Array)
], Channel.prototype, "voice_states", void 0);
tslib_1.__decorate([
    (0, typeorm_1.OneToMany)(() => ReadState_1.ReadState, (read_state) => read_state.channel, {
        cascade: true,
        orphanedRowAction: "delete",
    }),
    tslib_1.__metadata("design:type", Array)
], Channel.prototype, "read_states", void 0);
tslib_1.__decorate([
    (0, typeorm_1.OneToMany)(() => Webhook_1.Webhook, (webhook) => webhook.channel, {
        cascade: true,
        orphanedRowAction: "delete",
    }),
    tslib_1.__metadata("design:type", Array)
], Channel.prototype, "webhooks", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)(),
    tslib_1.__metadata("design:type", Number)
], Channel.prototype, "flags", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "varchar", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], Channel.prototype, "federated_instance", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    tslib_1.__metadata("design:type", Number)
], Channel.prototype, "default_thread_rate_limit_per_user", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "jsonb", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], Channel.prototype, "thread_metadata", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    tslib_1.__metadata("design:type", Number)
], Channel.prototype, "member_count", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    tslib_1.__metadata("design:type", Number)
], Channel.prototype, "message_count", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    tslib_1.__metadata("design:type", Number)
], Channel.prototype, "total_message_sent", void 0);
tslib_1.__decorate([
    (0, typeorm_1.JoinColumn)({
        name: "available_tags_ids",
        foreignKeyConstraintName: "FK_channel_available_tag_ids",
    }),
    (0, typeorm_1.OneToMany)(() => Tag_1.Tag, (tag) => tag.channel, {
        cascade: true,
        orphanedRowAction: "delete",
    }),
    tslib_1.__metadata("design:type", Array)
], Channel.prototype, "available_tags", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)("text", { array: true, nullable: true }),
    tslib_1.__metadata("design:type", Array)
], Channel.prototype, "applied_tags", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)("text", { nullable: true }),
    tslib_1.__metadata("design:type", Object)
], Channel.prototype, "status", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "timestamp with time zone", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], Channel.prototype, "e2ee_enabled_at", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "jsonb", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], Channel.prototype, "default_reaction_emoji", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "int", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], Channel.prototype, "default_sort_order", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "int", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], Channel.prototype, "default_forum_layout", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "varchar", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], Channel.prototype, "default_tag_setting", void 0);
exports.Channel = Channel = Channel_1 = tslib_1.__decorate([
    (0, typeorm_1.Entity)({
        name: "channels",
    })
], Channel);
//# sourceMappingURL=Channel.js.map