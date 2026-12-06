"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ReadyGuildDTO = exports.GUILD_VERSION_HORIZON = void 0;
const guildIsAvailable = (guild) => guild.unavailable != true;
exports.GUILD_VERSION_HORIZON = 30 * 24 * 60 * 60 * 1000;
const GUILD_VERSION_SETTLE = 10_000;
const versionOf = (entity) => Number(entity?.version ?? 0) || 0;
// Identify hands this guilds that already went through Guild.toJSON(), where the profile is { tag, badge: <hash> },
// as well as raw guilds where the hash is badge_hash and badge is the badge type; both come out as { tag, badge: <hash> }
function publicGuildProfile(profile) {
    if (!profile?.tag)
        return null;
    return {
        tag: profile.tag,
        badge: profile.badge_hash ?? (typeof profile.badge === "string" ? profile.badge : null),
    };
}
class ReadyGuildDTO {
    federated_instance;
    application_command_counts; // ????????????
    channels;
    data_mode; // what is this
    emojis;
    guild_scheduled_events;
    id;
    large;
    lazy;
    member_count;
    members;
    premium_subscription_count;
    properties;
    roles;
    stage_instances;
    stickers;
    threads;
    version;
    guild_hashes;
    unavailable;
    joined_at;
    partial_updates;
    constructor(guild, sync) {
        if (!guildIsAvailable(guild)) {
            this.id = guild.id;
            this.unavailable = true;
            return;
        }
        this.application_command_counts = {
            1: 5,
            2: 2,
            3: 2,
        }; // ????? // emma: this appears to always be an empty attrset...
        this.channels = guild.channels;
        this.data_mode = "full";
        this.emojis = guild.emojis;
        this.guild_scheduled_events = guild.guild_scheduled_events ?? [];
        this.id = guild.id;
        this.large = guild.large;
        this.lazy = true; // ??????????
        this.member_count = guild.member_count;
        this.members = guild.members?.map((x) => x.toPublicMember());
        this.premium_subscription_count = guild.premium_subscription_count;
        if (guild.federated_instance)
            this.federated_instance = guild.federated_instance;
        this.properties = {
            name: guild.name,
            description: guild.description,
            icon: guild.icon,
            splash: guild.splash,
            banner: guild.banner,
            features: guild.features,
            preferred_locale: guild.preferred_locale,
            owner_id: guild.owner_id,
            application_id: null, // ?????
            afk_channel_id: guild.afk_channel_id,
            afk_timeout: guild.afk_timeout,
            system_channel_id: guild.system_channel_id,
            verification_level: guild.verification_level,
            explicit_content_filter: guild.explicit_content_filter,
            default_message_notifications: guild.default_message_notifications,
            mfa_level: guild.mfa_level,
            vanity_url_code: guild.vanity_url_code ?? null,
            premium_tier: guild.premium_tier,
            premium_progress_bar_enabled: guild.premium_progress_bar_enabled,
            incidents_data: guild.incidents_data ?? null,
            system_channel_flags: guild.system_channel_flags,
            discovery_splash: guild.discovery_splash,
            rules_channel_id: guild.rules_channel_id,
            public_updates_channel_id: guild.public_updates_channel_id,
            max_video_channel_users: guild.max_video_channel_users,
            max_members: guild.max_members,
            nsfw_level: guild.nsfw_level,
            hub_type: null,
            home_header: null,
            id: guild.id,
            latest_onboarding_question_id: null,
            max_stage_video_channel_users: 50, // TODO
            nsfw: guild.nsfw,
            safety_alerts_channel_id: guild.safety_alerts_channel_id ?? null,
            premium_features: guild.premium_features,
            profile: publicGuildProfile(guild.profile),
            theme: guild.theme ?? null,
        };
        this.roles = guild.roles.map((x) => (typeof x.toJSON === "function" ? x.toJSON() : x));
        this.stage_instances = guild.stage_instances ?? [];
        this.stickers = guild.stickers;
        this.threads = guild.threads;
        this.guild_hashes = {};
        this.joined_at = guild.joined_at;
        const channelsVersion = versionOf({
            version: guild.channels_version,
        });
        const latest = Math.max(channelsVersion, ...[this.channels, this.roles, this.emojis, this.stickers].flatMap((list) => (list ?? []).map((entity) => versionOf(entity))), ...(sync?.deletes ?? []).map((entry) => versionOf(entry)));
        this.version = Math.min(latest, Date.now() - GUILD_VERSION_SETTLE);
        const since = sync?.version;
        if (since === undefined || !Number.isFinite(since) || since < Date.now() - exports.GUILD_VERSION_HORIZON || since > latest)
            return;
        const changed = (list) => (list ?? []).filter((entity) => versionOf(entity) > since);
        const deleted = (type) => sync.deletes.filter((entry) => entry.entity_type === type && versionOf(entry) > since).map((entry) => `${entry.entity_id}`);
        this.data_mode = "partial";
        this.partial_updates = {
            channels: channelsVersion > since ? this.channels : changed(this.channels),
            roles: changed(this.roles),
            emojis: changed(this.emojis),
            stickers: changed(this.stickers),
            deleted_channel_ids: deleted(0),
            deleted_role_ids: deleted(1),
            deleted_emoji_ids: deleted(2),
            deleted_sticker_ids: deleted(3),
        };
        Object.assign(this, {
            channels: undefined,
            roles: undefined,
            emojis: undefined,
            stickers: undefined,
        });
    }
    toJSON() {
        return this;
    }
}
exports.ReadyGuildDTO = ReadyGuildDTO;
//# sourceMappingURL=ReadyGuildDTO.js.map