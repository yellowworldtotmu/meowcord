"use strict";
var Guild_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.Guild = exports.PublicGuildRelations = exports.GuildBoostCount = exports.GuildBoostFeatures = exports.GuildPowerupFeatures = void 0;
const tslib_1 = require("tslib");
const Sql_1 = require("@spacebar/database/Sql");
const typeorm_1 = require("typeorm");
const extensions_1 = require("@spacebar/extensions");
const util_1 = require("@spacebar/util");
const schemas_1 = require("@spacebar/schemas");
const Ban_1 = require("./Ban");
const BaseClass_1 = require("./BaseClass");
const Channel_1 = require("./Channel");
const Emoji_1 = require("./Emoji");
const Invite_1 = require("./Invite");
const Member_1 = require("./Member");
const Role_1 = require("./Role");
const Sticker_1 = require("./Sticker");
const Template_1 = require("./Template");
const User_1 = require("./User");
const VoiceState_1 = require("./VoiceState");
const Webhook_1 = require("./Webhook");
const Categories_1 = require("./Categories");
exports.GuildPowerupFeatures = [
    "ENHANCED_ROLE_COLORS",
    "GUILD_TAGS",
    "GUILD_TAGS_BADGE_PACK_PETS",
    "GUILD_TAGS_BADGE_PACK_FLEX",
    "GUILD_TAGS_BADGE_PACK_PLANT",
    "GUILD_TAGS_BADGE_PACK_CREEPY_CRAWLIES",
    "GUILD_THEME",
];
exports.GuildBoostFeatures = ["ANIMATED_BANNER", "ANIMATED_ICON", "BANNER", "INVITE_SPLASH", "ROLE_ICONS", "VANITY_URL", "PREMIUM_TIER_3_OVERRIDE", ...exports.GuildPowerupFeatures];
exports.GuildBoostCount = 33;
exports.PublicGuildRelations = [
    "channels",
    "emojis",
    "roles",
    "stickers",
    "voice_states",
    // "members",		// TODO: These are public, but all members should not be fetched.
    // "members.user",
];
let Guild = Guild_1 = class Guild extends BaseClass_1.BaseClass {
    afk_channel_id;
    afk_channel;
    afk_timeout;
    // * commented out -> use owner instead
    // application id of the guild creator if it is bot-created
    // @Column({ nullable: true })
    // application?: string;
    bans;
    banner;
    default_message_notifications;
    description;
    discovery_splash;
    explicit_content_filter;
    safety_alerts_channel_id;
    features = []; //TODO use enum
    //TODO: https://discord.com/developers/docs/resources/guild#guild-object-guild-features
    primary_category_id;
    icon;
    large = false;
    max_members;
    max_presences;
    max_video_channel_users;
    member_count;
    presence_count; // users online
    members;
    roles;
    channels;
    template_id;
    template;
    emojis;
    stickers;
    invites;
    voice_states;
    webhooks;
    mfa_level;
    name;
    owner_id; // optional to allow for ownerless guilds
    owner; // optional to allow for ownerless guilds
    preferred_locale;
    premium_subscription_count;
    premium_tier; // crowd premium level
    public_updates_channel_id;
    public_updates_channel;
    rules_channel_id;
    rules_channel;
    region;
    splash;
    system_channel_id;
    system_channel;
    system_channel_flags;
    unavailable = false;
    verification_level;
    /**
     * DEPRECATED: Look at the new Guild onboarding screens.
     */
    welcome_screen;
    widget_channel_id;
    widget_channel;
    widget_enabled = true;
    nsfw_level;
    nsfw = false;
    // TODO: nested guilds
    parent;
    // only for developer portal
    permissions;
    //new guild settings, 11/08/2022:
    premium_progress_bar_enabled = false;
    channel_ordering;
    channels_version;
    discovery_weight = 0;
    discovery_excluded = false;
    global_discovery = false;
    global_discovery_hidden = false;
    global_discovery_verified = false;
    federated_instance;
    vanity_url_code;
    profile;
    home_settings;
    onboarding;
    member_verification;
    discovery_metadata;
    incidents_data;
    theme;
    premium_features;
    applyBoostPerks() {
        this.premium_tier = schemas_1.GuildPremiumTier.TIER_3;
        this.premium_subscription_count = Math.max(this.premium_subscription_count ?? 0, exports.GuildBoostCount);
        this.features = [...new Set([...(this.features ?? []), ...exports.GuildBoostFeatures])];
        this.premium_features = {
            features: exports.GuildPowerupFeatures,
            additional_emoji_slots: 200,
            additional_sticker_slots: 55,
            additional_sound_slots: 40,
        };
    }
    static async countOnlineMembersIn(guild_ids) {
        if (!guild_ids.length)
            return new Map();
        const rows = await Guild_1.query(`SELECT m.guild_id, CAST(COUNT(DISTINCT m.id) AS integer) AS count FROM members m JOIN sessions s ON s.user_id = m.id WHERE ${(0, Sql_1.sqlArrayIncludes)("m.guild_id", "$1")} AND s.status IN ('online', 'idle', 'dnd') GROUP BY m.guild_id`, [guild_ids]);
        return new Map(rows.map((x) => [`${x.guild_id}`, x.count]));
    }
    static async countOnlineMembers(guild_id) {
        const [{ count }] = await Guild_1.query(`SELECT CAST(COUNT(DISTINCT m.id) AS integer) AS count FROM members m JOIN sessions s ON s.user_id = m.id WHERE m.guild_id = $1 AND s.status IN ('online', 'idle', 'dnd')`, [guild_id]);
        return count;
    }
    async toDiscoverableGuild(includeUndiscoverable = false, context) {
        if (!includeUndiscoverable && !this.features.includes("DISCOVERABLE")) {
            return null;
        }
        const category = this.primary_category_id == null
            ? null
            : context
                ? (context.categories.get(this.primary_category_id) ?? null)
                : await Categories_1.Categories.findOne({ where: { id: this.primary_category_id } });
        return {
            id: this.id,
            name: this.name,
            icon: this.icon ?? null,
            description: this.description ?? null,
            banner: this.banner ?? null,
            splash: this.splash ?? null,
            discovery_splash: this.discovery_splash ?? null,
            features: this.features,
            vanity_url_code: this.vanity_url_code ?? null,
            preferred_locale: this.preferred_locale || "en",
            premium_subscription_count: this.premium_subscription_count ?? 0,
            approximate_member_count: this.member_count ?? 1,
            approximate_presence_count: context ? (context.online.get(this.id) ?? 0) : await Guild_1.countOnlineMembers(this.id),
            emojis: this.emojis?.map((e) => e.toJSON()) ?? undefined,
            emoji_count: this.emojis ? this.emojis.length : undefined,
            stickers: this.stickers?.map((s) => s.toJSON()) ?? undefined,
            sticker_count: this.stickers ? this.stickers.length : undefined,
            auto_removed: false,
            primary_category_id: category ? this.primary_category_id : 0,
            keywords: this.discovery_metadata?.keywords ?? [],
            is_published: this.features.includes("DISCOVERABLE"),
            reasons_to_join: (this.discovery_metadata?.reasons_to_join ?? []).map((reason) => ({
                reason: reason.reason,
                emoji_id: reason.emoji_id ?? undefined,
                emoji_name: reason.emoji_name ?? undefined,
            })),
            created_at: new Date(util_1.Snowflake.deconstruct(this.id).timestamp).toISOString(),
            primary_category: category?.toJSON(),
        };
    }
    toIntegrationGuild() {
        return {
            id: this.id,
            name: this.name,
            icon: this.icon ?? null,
        };
    }
    static async createGuild(body) {
        const guild_id = util_1.Snowflake.generate();
        const guild = await Guild_1.create({
            id: guild_id,
            name: body.name || "Spacebar",
            icon: await (0, util_1.handleFile)(`/icons/${guild_id}`, body.icon),
            owner_id: body.owner_id, // TODO: need to figure out a way for ownerless guilds and multiply-owned guilds
            presence_count: 0,
            member_count: 0, // will automatically be increased by addMember()
            mfa_level: 0,
            preferred_locale: "en-US",
            premium_subscription_count: exports.GuildBoostCount,
            premium_tier: schemas_1.GuildPremiumTier.TIER_3,
            system_channel_flags: 4, // defaults effect: suppress the setup tips to save performance
            nsfw_level: 0,
            verification_level: 0,
            welcome_screen: {
                enabled: false,
                description: "",
                welcome_channels: [],
            },
            channel_ordering: [],
            afk_timeout: util_1.Config.get().defaults.guild.afkTimeout,
            default_message_notifications: util_1.Config.get().defaults.guild.defaultMessageNotifications,
            explicit_content_filter: util_1.Config.get().defaults.guild.explicitContentFilter,
            features: [...new Set([...util_1.Config.get().guild.defaultFeatures, ...exports.GuildBoostFeatures])],
            max_members: util_1.Config.get().limits.guild.maxMembers,
            max_presences: util_1.Config.get().defaults.guild.maxPresences,
            max_video_channel_users: util_1.Config.get().defaults.guild.maxVideoChannelUsers,
            region: util_1.Config.get().regions.default,
        }).save();
        // we have to create the role _after_ the guild because else we would get a foreign key error
        // TODO: make the @everyone a pseudorole that is dynamically generated at runtime so we can save storage
        await Role_1.Role.create({
            id: guild_id,
            guild_id: guild_id,
            color: 0,
            colors: { primary_color: 0 },
            hoist: false,
            managed: false,
            mentionable: false,
            name: "@everyone",
            permissions: "2248473465835073",
            position: 0,
            icon: undefined,
            unicode_emoji: undefined,
            flags: 0, // TODO?
        }).save();
        const roleIds = new Map([["0", guild_id]]);
        for (const [index, role] of (body.roles ?? []).entries()) {
            const id = role.id === body.source_guild_id || `${role.id}` === "0" ? guild_id : util_1.Snowflake.generate();
            roleIds.set(`${role.id}`, id);
            await Role_1.Role.create({
                color: 0,
                hoist: false,
                managed: false,
                mentionable: false,
                permissions: "0",
                flags: 0,
                position: index,
                ...role,
                colors: role.colors ?? { primary_color: role.color ?? 0 },
                guild_id,
                id,
            }).save();
        }
        if (!body.channels || !body.channels.length) {
            body.channels = [
                { id: "00", type: 4, name: "Text Channels" },
                { id: "01", type: 0, name: "general", nsfw: false, parent_id: "00" },
                { id: "10", type: 4, name: "Voice Channels" },
                { id: "11", type: 2, name: "General", parent_id: "10" },
            ];
        }
        const ids = new Map();
        body.channels.forEach((x) => {
            if (x.id != null) {
                ids.set(x.id, util_1.Snowflake.generate());
            }
        });
        const ordered = body.channels.map((channel) => ({
            ...channel,
            id: ids.get(channel.id) || util_1.Snowflake.generate(),
            parent_id: ids.get(channel.parent_id),
        }));
        for (const channel of [...ordered.filter((c) => !c.parent_id), ...ordered.filter((c) => c.parent_id)]) {
            await Channel_1.Channel.createChannel({
                ...channel,
                guild_id,
                permission_overwrites: (channel.permission_overwrites ?? [])
                    .filter((o) => o.type !== 0 || roleIds.has(`${o.id}`))
                    .map((o) => ({ ...o, id: o.type === 0 ? roleIds.get(`${o.id}`) : o.id })),
            }, body.owner_id, {
                keepId: true,
                skipExistsCheck: true,
                skipPermissionCheck: true,
                skipEventEmit: true,
            });
        }
        guild.channel_ordering = ordered.map((c) => c.id);
        await Guild_1.update({ id: guild_id }, { channel_ordering: guild.channel_ordering });
        const textChannels = ordered.filter((channel) => channel.type === schemas_1.ChannelType.GUILD_TEXT);
        const systemChannelId = (textChannels.find((channel) => body.system_channel_id != null && body.channels[ordered.indexOf(channel)].id == body.system_channel_id) ?? textChannels[0])?.id;
        if (systemChannelId) {
            guild.system_channel_id = systemChannelId;
            await Guild_1.update({ id: guild.id }, { system_channel_id: systemChannelId });
        }
        return guild;
    }
    static async insertChannelInOrder(guild_id, channel_id, insertPoint, guild, manager) {
        if (!guild)
            guild = await (manager?.getRepository(Guild_1) ?? Guild_1.getRepository()).findOneOrFail({
                where: { id: guild_id },
                select: { channel_ordering: true },
            });
        guild.channel_ordering ??= [];
        let position;
        if (typeof insertPoint == "string")
            position = guild.channel_ordering.indexOf(insertPoint) + 1;
        else
            position = insertPoint;
        (0, extensions_1.arrayRemove)(guild.channel_ordering, channel_id);
        guild.channel_ordering.splice(position, 0, channel_id);
        await (manager?.getRepository(Guild_1) ?? Guild_1.getRepository()).update({ id: guild_id }, { channel_ordering: guild.channel_ordering });
        return position;
    }
    static async emitUpdate(guild_id) {
        const guild = await Guild_1.findOneOrFail({
            where: { id: guild_id },
            relations: { emojis: true, roles: true, stickers: true },
        });
        await (0, util_1.emitEvent)({
            event: "GUILD_UPDATE",
            data: guild.toJSON(),
            guild_id,
        });
    }
    toJSON() {
        return {
            ...this,
            unavailable: this.unavailable == false ? undefined : true,
            channel_ordering: undefined,
            discovery_weight: undefined,
            discovery_excluded: undefined,
            global_discovery: undefined,
            global_discovery_hidden: undefined,
            global_discovery_verified: undefined,
            vanity_url_code: this.vanity_url_code ?? null,
            incidents_data: this.incidents_data ?? null,
            safety_alerts_channel_id: this.safety_alerts_channel_id ?? null,
            theme: this.theme ?? null,
            profile: this.profile?.tag
                ? {
                    tag: this.profile.tag,
                    badge: this.profile.badge_hash ?? null,
                }
                : null,
            home_settings: undefined,
            onboarding: undefined,
            member_verification: undefined,
            discovery_metadata: undefined,
            parent: undefined,
            primary_category_id: undefined,
            nsfw: undefined,
            template_id: undefined,
            presence_count: undefined,
        };
    }
    toInviteGuild() {
        return {
            id: this.id,
            name: this.name,
            icon: this.icon ?? null,
            description: this.description ?? null,
            banner: this.banner ?? null,
            splash: this.splash ?? null,
            verification_level: this.verification_level ?? schemas_1.GuildVerificationLevel.NONE,
            features: this.features,
            vanity_url_code: this.vanity_url_code ?? null,
            premium_subscription_count: this.premium_subscription_count,
            premium_tier: this.premium_tier ?? schemas_1.GuildPremiumTier.NONE,
            nsfw: this.nsfw,
            nsfw_level: this.nsfw_level ?? schemas_1.GuildNsfwLevel.DEFAULT,
        };
    }
    static async countPresences(guild_id) {
        const [{ count }] = await Member_1.Member.query(`SELECT COUNT(DISTINCT s.user_id) AS count FROM sessions s INNER JOIN members m ON m.id = s.user_id WHERE m.guild_id = $1 AND s.status NOT IN ('offline', 'invisible')`, [guild_id]);
        return Number(count) || 0;
    }
    async withPresenceCount() {
        this.presence_count = await Guild_1.countPresences(this.id);
        return this;
    }
    toGuildProfile() {
        const profile = this.profile ?? {};
        return {
            id: this.id,
            name: this.name,
            icon_hash: this.icon ?? null,
            member_count: this.member_count ?? 0,
            online_count: this.presence_count ?? 0,
            description: this.description ?? "",
            brand_color_primary: profile.brand_color_primary ?? undefined,
            game_application_ids: profile.game_application_ids ?? [],
            game_activity: {},
            tag: profile.tag ?? null,
            badge: profile.badge ?? null,
            badge_color_primary: profile.badge_color_primary || null,
            badge_color_secondary: profile.badge_color_secondary || null,
            badge_hash: profile.badge_hash ?? "",
            traits: (profile.traits ?? []).map((trait) => ({
                ...trait,
                emoji_id: trait.emoji_id ?? null,
                emoji_name: trait.emoji_name ?? null,
                emoji_animated: trait.emoji_animated ?? false,
            })),
            features: this.features,
            visibility: profile.visibility ?? schemas_1.GuildVisibilityLevel.PUBLIC,
            custom_banner_hash: profile.custom_banner_hash ?? null,
            premium_subscription_count: this.premium_subscription_count ?? 0,
            premium_tier: this.premium_tier ?? schemas_1.GuildPremiumTier.NONE,
            banner_hash: null,
        };
    }
};
exports.Guild = Guild;
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: String, nullable: true }),
    tslib_1.__metadata("design:type", Object)
], Guild.prototype, "afk_channel_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.JoinColumn)({ name: "afk_channel_id", foreignKeyConstraintName: "FK_guild_afk_channel_id" }),
    (0, typeorm_1.ManyToOne)(() => Channel_1.Channel),
    tslib_1.__metadata("design:type", Channel_1.Channel)
], Guild.prototype, "afk_channel", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    tslib_1.__metadata("design:type", Number)
], Guild.prototype, "afk_timeout", void 0);
tslib_1.__decorate([
    (0, typeorm_1.JoinColumn)({ name: "ban_ids", foreignKeyConstraintName: "FK_guild_ban_ids" }),
    (0, typeorm_1.OneToMany)(() => Ban_1.Ban, (ban) => ban.guild, {
        cascade: true,
        orphanedRowAction: "delete",
    }),
    tslib_1.__metadata("design:type", Array)
], Guild.prototype, "bans", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    tslib_1.__metadata("design:type", String)
], Guild.prototype, "banner", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    tslib_1.__metadata("design:type", Number)
], Guild.prototype, "default_message_notifications", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    tslib_1.__metadata("design:type", String)
], Guild.prototype, "description", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    tslib_1.__metadata("design:type", String)
], Guild.prototype, "discovery_splash", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    tslib_1.__metadata("design:type", Number)
], Guild.prototype, "explicit_content_filter", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "int8", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], Guild.prototype, "safety_alerts_channel_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "varchar", array: true }),
    tslib_1.__metadata("design:type", Array)
], Guild.prototype, "features", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "int2", nullable: true }),
    tslib_1.__metadata("design:type", Number)
], Guild.prototype, "primary_category_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    tslib_1.__metadata("design:type", String)
], Guild.prototype, "icon", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)(),
    tslib_1.__metadata("design:type", Boolean)
], Guild.prototype, "large", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    tslib_1.__metadata("design:type", Number)
], Guild.prototype, "max_members", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    tslib_1.__metadata("design:type", Number)
], Guild.prototype, "max_presences", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    tslib_1.__metadata("design:type", Number)
], Guild.prototype, "max_video_channel_users", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    tslib_1.__metadata("design:type", Number)
], Guild.prototype, "member_count", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    tslib_1.__metadata("design:type", Number)
], Guild.prototype, "presence_count", void 0);
tslib_1.__decorate([
    (0, typeorm_1.OneToMany)(() => Member_1.Member, (member) => member.guild, {
        cascade: true,
        orphanedRowAction: "delete",
        onDelete: "CASCADE",
    }),
    tslib_1.__metadata("design:type", Array)
], Guild.prototype, "members", void 0);
tslib_1.__decorate([
    (0, typeorm_1.JoinColumn)({ name: "role_ids", foreignKeyConstraintName: "FK_guild_role_ids" }),
    (0, typeorm_1.OneToMany)(() => Role_1.Role, (role) => role.guild, {
        cascade: true,
        orphanedRowAction: "delete",
        onDelete: "CASCADE",
    }),
    tslib_1.__metadata("design:type", Array)
], Guild.prototype, "roles", void 0);
tslib_1.__decorate([
    (0, typeorm_1.JoinColumn)({ name: "channel_ids", foreignKeyConstraintName: "FK_guild_channel_ids" }),
    (0, typeorm_1.OneToMany)(() => Channel_1.Channel, (channel) => channel.guild, {
        cascade: true,
        orphanedRowAction: "delete",
    }),
    tslib_1.__metadata("design:type", Array)
], Guild.prototype, "channels", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    tslib_1.__metadata("design:type", String)
], Guild.prototype, "template_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.JoinColumn)({
        name: "template_id",
        referencedColumnName: "id",
        foreignKeyConstraintName: "FK_guild_template_id",
    }),
    (0, typeorm_1.ManyToOne)(() => Template_1.Template),
    tslib_1.__metadata("design:type", Template_1.Template)
], Guild.prototype, "template", void 0);
tslib_1.__decorate([
    (0, typeorm_1.JoinColumn)({ name: "emoji_ids", foreignKeyConstraintName: "FK_guild_emoji_ids" }),
    (0, typeorm_1.OneToMany)(() => Emoji_1.Emoji, (emoji) => emoji.guild, {
        cascade: true,
        orphanedRowAction: "delete",
        onDelete: "CASCADE",
    }),
    tslib_1.__metadata("design:type", Array)
], Guild.prototype, "emojis", void 0);
tslib_1.__decorate([
    (0, typeorm_1.JoinColumn)({ name: "sticker_ids", foreignKeyConstraintName: "FK_guild_sticker_ids" }),
    (0, typeorm_1.OneToMany)(() => Sticker_1.Sticker, (sticker) => sticker.guild, {
        cascade: true,
        orphanedRowAction: "delete",
        onDelete: "CASCADE",
    }),
    tslib_1.__metadata("design:type", Array)
], Guild.prototype, "stickers", void 0);
tslib_1.__decorate([
    (0, typeorm_1.JoinColumn)({ name: "invite_ids", foreignKeyConstraintName: "FK_guild_invite_ids" }),
    (0, typeorm_1.OneToMany)(() => Invite_1.Invite, (invite) => invite.guild, {
        cascade: true,
        orphanedRowAction: "delete",
        onDelete: "CASCADE",
    }),
    tslib_1.__metadata("design:type", Array)
], Guild.prototype, "invites", void 0);
tslib_1.__decorate([
    (0, typeorm_1.JoinColumn)({ name: "voice_state_ids", foreignKeyConstraintName: "FK_guild_voice_state_ids" }),
    (0, typeorm_1.OneToMany)(() => VoiceState_1.VoiceState, (voicestate) => voicestate.guild, {
        cascade: true,
        orphanedRowAction: "delete",
        onDelete: "CASCADE",
    }),
    tslib_1.__metadata("design:type", Array)
], Guild.prototype, "voice_states", void 0);
tslib_1.__decorate([
    (0, typeorm_1.JoinColumn)({ name: "webhook_ids", foreignKeyConstraintName: "FK_guild_webhook_ids" }),
    (0, typeorm_1.OneToMany)(() => Webhook_1.Webhook, (webhook) => webhook.guild, {
        cascade: true,
        orphanedRowAction: "delete",
        onDelete: "CASCADE",
    }),
    tslib_1.__metadata("design:type", Array)
], Guild.prototype, "webhooks", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    tslib_1.__metadata("design:type", Number)
], Guild.prototype, "mfa_level", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)(),
    tslib_1.__metadata("design:type", String)
], Guild.prototype, "name", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    tslib_1.__metadata("design:type", String)
], Guild.prototype, "owner_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.JoinColumn)({
        name: "owner_id",
        referencedColumnName: "id",
        foreignKeyConstraintName: "FK_guild_owner_id",
    }),
    (0, typeorm_1.ManyToOne)(() => User_1.User),
    tslib_1.__metadata("design:type", User_1.User)
], Guild.prototype, "owner", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    tslib_1.__metadata("design:type", String)
], Guild.prototype, "preferred_locale", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    tslib_1.__metadata("design:type", Number)
], Guild.prototype, "premium_subscription_count", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)(),
    tslib_1.__metadata("design:type", Number)
], Guild.prototype, "premium_tier", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: String, nullable: true }),
    tslib_1.__metadata("design:type", Object)
], Guild.prototype, "public_updates_channel_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.JoinColumn)({
        name: "public_updates_channel_id",
        foreignKeyConstraintName: "FK_guild_public_updates_channel_id",
    }),
    (0, typeorm_1.ManyToOne)(() => Channel_1.Channel),
    tslib_1.__metadata("design:type", Channel_1.Channel)
], Guild.prototype, "public_updates_channel", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: String, nullable: true }),
    tslib_1.__metadata("design:type", Object)
], Guild.prototype, "rules_channel_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.JoinColumn)({ name: "rules_channel_id", foreignKeyConstraintName: "FK_guild_rules_channel_id" }),
    (0, typeorm_1.ManyToOne)(() => Channel_1.Channel),
    tslib_1.__metadata("design:type", String)
], Guild.prototype, "rules_channel", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    tslib_1.__metadata("design:type", String)
], Guild.prototype, "region", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    tslib_1.__metadata("design:type", String)
], Guild.prototype, "splash", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: String, nullable: true }),
    tslib_1.__metadata("design:type", Object)
], Guild.prototype, "system_channel_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.JoinColumn)({ name: "system_channel_id", foreignKeyConstraintName: "FK_guild_system_channel_id" }),
    (0, typeorm_1.ManyToOne)(() => Channel_1.Channel),
    tslib_1.__metadata("design:type", Channel_1.Channel)
], Guild.prototype, "system_channel", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    tslib_1.__metadata("design:type", Number)
], Guild.prototype, "system_channel_flags", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)(),
    tslib_1.__metadata("design:type", Boolean)
], Guild.prototype, "unavailable", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    tslib_1.__metadata("design:type", Number)
], Guild.prototype, "verification_level", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "jsonb" }),
    tslib_1.__metadata("design:type", Object)
], Guild.prototype, "welcome_screen", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true, type: "int8" }),
    tslib_1.__metadata("design:type", Object)
], Guild.prototype, "widget_channel_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.JoinColumn)({ name: "widget_channel_id", foreignKeyConstraintName: "FK_guild_widget_channel_id" }),
    (0, typeorm_1.ManyToOne)(() => Channel_1.Channel),
    tslib_1.__metadata("design:type", Channel_1.Channel)
], Guild.prototype, "widget_channel", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)(),
    tslib_1.__metadata("design:type", Boolean)
], Guild.prototype, "widget_enabled", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    tslib_1.__metadata("design:type", Number)
], Guild.prototype, "nsfw_level", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)(),
    tslib_1.__metadata("design:type", Boolean)
], Guild.prototype, "nsfw", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    tslib_1.__metadata("design:type", String)
], Guild.prototype, "parent", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    tslib_1.__metadata("design:type", Boolean)
], Guild.prototype, "premium_progress_bar_enabled", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ select: false, type: "int8", array: true }),
    tslib_1.__metadata("design:type", Array)
], Guild.prototype, "channel_ordering", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ select: false, type: "bigint", default: 0 }),
    tslib_1.__metadata("design:type", String)
], Guild.prototype, "channels_version", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ default: 0 }),
    tslib_1.__metadata("design:type", Number)
], Guild.prototype, "discovery_weight", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ default: false }),
    tslib_1.__metadata("design:type", Boolean)
], Guild.prototype, "discovery_excluded", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ default: false }),
    tslib_1.__metadata("design:type", Boolean)
], Guild.prototype, "global_discovery", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ default: false }),
    tslib_1.__metadata("design:type", Boolean)
], Guild.prototype, "global_discovery_hidden", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ default: false }),
    tslib_1.__metadata("design:type", Boolean)
], Guild.prototype, "global_discovery_verified", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "varchar", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], Guild.prototype, "federated_instance", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: String, nullable: true }),
    tslib_1.__metadata("design:type", Object)
], Guild.prototype, "vanity_url_code", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "jsonb", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], Guild.prototype, "profile", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "jsonb", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], Guild.prototype, "home_settings", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "jsonb", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], Guild.prototype, "onboarding", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "jsonb", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], Guild.prototype, "member_verification", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "jsonb", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], Guild.prototype, "discovery_metadata", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "jsonb", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], Guild.prototype, "incidents_data", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "jsonb", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], Guild.prototype, "theme", void 0);
tslib_1.__decorate([
    (0, typeorm_1.AfterLoad)(),
    tslib_1.__metadata("design:type", Function),
    tslib_1.__metadata("design:paramtypes", []),
    tslib_1.__metadata("design:returntype", void 0)
], Guild.prototype, "applyBoostPerks", null);
exports.Guild = Guild = Guild_1 = tslib_1.__decorate([
    (0, typeorm_1.Entity)({
        name: "guilds",
    })
], Guild);
//# sourceMappingURL=Guild.js.map