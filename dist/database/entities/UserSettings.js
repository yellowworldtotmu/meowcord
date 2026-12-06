"use strict";
var UserSettings_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.UserSettings = void 0;
const tslib_1 = require("tslib");
const typeorm_1 = require("typeorm");
const BaseClass_1 = require("./BaseClass");
const THEMES = ["dark", "light", "darker", "midnight"];
const FRIEND_SOURCE_MUTUAL_FRIENDS = 2;
const FRIEND_SOURCE_MUTUAL_GUILDS = 4;
const FRIEND_SOURCE_ALL = 14;
let UserSettings = UserSettings_1 = class UserSettings extends BaseClass_1.BaseClassWithoutId {
    index;
    afk_timeout = 3600;
    allow_accessibility_detection = true;
    animate_emoji = true;
    animate_stickers = 0;
    contact_sync_enabled = false;
    convert_emoticons = false;
    custom_status = null;
    default_guilds_restricted = false;
    detect_platform_accounts = false;
    developer_mode = false;
    disable_games_tab = true;
    enable_tts_command = false;
    explicit_content_filter = 0;
    friend_discovery_flags = 0;
    friend_source_flags = { all: true };
    gateway_connected = false;
    gif_auto_play = false;
    guild_folders = []; // every top guild is displayed as a "folder"
    guild_positions = []; // guild ids ordered by position
    inline_attachment_media = true;
    inline_embed_media = true;
    locale = "en-US"; // en_US
    message_display_compact = false;
    native_phone_integration_enabled = true;
    render_embeds = true;
    render_reactions = true;
    restricted_guilds = [];
    show_current_game = true;
    status = "online";
    stream_notifications_enabled = false;
    theme = "dark"; // dark
    timezone_offset = 0; // e.g -60
    view_nsfw_guilds = true;
    toLegacy(proto) {
        const { textAndImages: text, privacy, voiceAndVideo: voice, status, localization, appearance, gameLibrary, guildFolders } = proto ?? {};
        const flags = privacy?.friendSourceFlags?.value ?? FRIEND_SOURCE_ALL;
        const custom = status?.customStatus;
        const expires = Number(custom?.expiresAtMs ?? 0);
        return {
            ...this,
            index: undefined,
            activity_restricted_guild_ids: privacy?.activityRestrictedGuildIds.map(String) ?? [],
            activity_joining_restricted_guild_ids: privacy?.activityJoiningRestrictedGuildIds.map(String) ?? [],
            afk_timeout: voice?.afkTimeout?.value ?? 60,
            allow_accessibility_detection: privacy?.allowAccessibilityDetection ?? false,
            allow_activity_party_privacy_friends: privacy?.allowActivityPartyPrivacyFriends?.value ?? true,
            allow_activity_party_privacy_voice_channel: privacy?.allowActivityPartyPrivacyVoiceChannel?.value ?? true,
            animate_emoji: text?.animateEmoji?.value ?? true,
            animate_stickers: text?.animateStickers?.value ?? 0,
            contact_sync_enabled: privacy?.contactSyncEnabled?.value ?? false,
            convert_emoticons: text?.convertEmoticons?.value ?? true,
            custom_status: custom && (custom.text || custom.emojiName)
                ? {
                    text: custom.text || null,
                    emoji_id: custom.emojiId ? String(custom.emojiId) : null,
                    emoji_name: custom.emojiName || null,
                    expires_at: expires ? new Date(expires).toISOString() : null,
                }
                : null,
            default_guilds_restricted: privacy?.defaultGuildsRestricted ?? false,
            detect_platform_accounts: privacy?.detectPlatformAccounts?.value ?? true,
            developer_mode: appearance?.developerMode ?? false,
            disable_games_tab: gameLibrary?.disableGamesTab?.value ?? false,
            enable_tts_command: text?.enableTtsCommand?.value ?? true,
            explicit_content_filter: text?.explicitContentFilter?.value ?? 1,
            friend_discovery_flags: privacy?.friendDiscoveryFlags?.value ?? 0,
            friend_source_flags: (flags & FRIEND_SOURCE_ALL) === FRIEND_SOURCE_ALL
                ? { all: true }
                : {
                    mutual_friends: !!(flags & FRIEND_SOURCE_MUTUAL_FRIENDS),
                    mutual_guilds: !!(flags & FRIEND_SOURCE_MUTUAL_GUILDS),
                },
            gif_auto_play: text?.gifAutoPlay?.value ?? true,
            guild_folders: guildFolders?.folders.map((folder) => ({
                guild_ids: folder.guildIds.map(String),
                id: folder.id ? Number(folder.id.value) : null,
                name: folder.name?.value ?? null,
                color: folder.color ? Number(folder.color.value) : null,
            })) ?? this.guild_folders,
            guild_positions: guildFolders?.guildPositions.map(String) ?? this.guild_positions,
            inline_attachment_media: text?.inlineAttachmentMedia?.value ?? true,
            inline_embed_media: text?.inlineEmbedMedia?.value ?? true,
            locale: localization?.locale?.value || this.locale,
            message_display_compact: text?.messageDisplayCompact?.value ?? false,
            native_phone_integration_enabled: voice?.nativePhoneIntegrationEnabled?.value ?? true,
            passwordless: privacy?.passwordless?.value ?? true,
            render_embeds: text?.renderEmbeds?.value ?? true,
            render_reactions: text?.renderReactions?.value ?? true,
            restricted_guilds: privacy?.restrictedGuildIds.map(String) ?? [],
            show_current_game: status?.showCurrentGame?.value ?? true,
            status: status?.status?.value || this.status,
            stream_notifications_enabled: voice?.streamNotificationsEnabled?.value ?? true,
            theme: THEMES[(appearance?.theme ?? 0) - 1] ?? "dark",
            timezone_offset: localization?.timezoneOffset?.value ?? this.timezone_offset,
            view_nsfw_commands: text?.viewNsfwCommands?.value ?? false,
            view_nsfw_guilds: text?.viewNsfwGuilds?.value ?? false,
        };
    }
    static toProtoCategories(body) {
        const categories = {};
        const set = (category, key, value) => {
            if (value !== undefined)
                categories[category] = { ...categories[category], [key]: value };
        };
        const ids = (list) => list?.map(String);
        const sources = body.friend_source_flags;
        const custom = body.custom_status;
        set("voiceAndVideo", "afkTimeout", body.afk_timeout);
        set("voiceAndVideo", "nativePhoneIntegrationEnabled", body.native_phone_integration_enabled);
        set("voiceAndVideo", "streamNotificationsEnabled", body.stream_notifications_enabled);
        set("privacy", "activityRestrictedGuildIds", ids(body.activity_restricted_guild_ids));
        set("privacy", "activityJoiningRestrictedGuildIds", ids(body.activity_joining_restricted_guild_ids));
        set("privacy", "allowAccessibilityDetection", body.allow_accessibility_detection);
        set("privacy", "allowActivityPartyPrivacyFriends", body.allow_activity_party_privacy_friends);
        set("privacy", "allowActivityPartyPrivacyVoiceChannel", body.allow_activity_party_privacy_voice_channel);
        set("privacy", "contactSyncEnabled", body.contact_sync_enabled);
        set("privacy", "defaultGuildsRestricted", body.default_guilds_restricted);
        set("privacy", "detectPlatformAccounts", body.detect_platform_accounts);
        set("privacy", "friendDiscoveryFlags", body.friend_discovery_flags);
        set("privacy", "friendSourceFlags", sources === undefined
            ? undefined
            : !sources || sources.all
                ? FRIEND_SOURCE_ALL
                : (sources.mutual_friends ? FRIEND_SOURCE_MUTUAL_FRIENDS : 0) | (sources.mutual_guilds ? FRIEND_SOURCE_MUTUAL_GUILDS : 0));
        set("privacy", "passwordless", body.passwordless);
        set("privacy", "restrictedGuildIds", ids(body.restricted_guilds));
        set("privacy", "slayerSdkReceiveDmsInGame", body.slayer_sdk_receive_dms_in_game);
        set("textAndImages", "animateEmoji", body.animate_emoji);
        set("textAndImages", "animateStickers", body.animate_stickers);
        set("textAndImages", "convertEmoticons", body.convert_emoticons);
        set("textAndImages", "enableTtsCommand", body.enable_tts_command);
        set("textAndImages", "explicitContentFilter", body.explicit_content_filter);
        set("textAndImages", "gifAutoPlay", body.gif_auto_play);
        set("textAndImages", "inlineAttachmentMedia", body.inline_attachment_media);
        set("textAndImages", "inlineEmbedMedia", body.inline_embed_media);
        set("textAndImages", "messageDisplayCompact", body.message_display_compact);
        set("textAndImages", "renderEmbeds", body.render_embeds);
        set("textAndImages", "renderReactions", body.render_reactions);
        set("textAndImages", "viewNsfwCommands", body.view_nsfw_commands);
        set("textAndImages", "viewNsfwGuilds", body.view_nsfw_guilds);
        set("appearance", "developerMode", body.developer_mode);
        set("appearance", "theme", body.theme && THEMES.indexOf(body.theme) + 1);
        set("gameLibrary", "disableGamesTab", body.disable_games_tab);
        set("localization", "locale", body.locale);
        set("localization", "timezoneOffset", body.timezone_offset);
        set("status", "status", body.status);
        set("status", "showCurrentGame", body.show_current_game);
        set("status", "customStatus", custom === undefined
            ? undefined
            : custom && {
                text: custom.text ?? "",
                emojiId: custom.emoji_id ?? "0",
                emojiName: custom.emoji_name ?? "",
                expiresAtMs: String(custom.expires_at ? new Date(custom.expires_at).getTime() : 0),
                createdAtMs: String(Date.now()),
            });
        set("guildFolders", "folders", body.guild_folders?.map((folder) => ({
            guildIds: folder.guild_ids.map(String),
            ...(folder.id != null && { id: String(folder.id) }),
            ...(folder.name != null && { name: folder.name }),
            ...(folder.color != null && { color: String(folder.color) }),
        })));
        return categories;
    }
    static async getOrDefault(userId) {
        // raw sql query
        const userSettingsIndex = (await this.getRepository().query('SELECT "settingsIndex" FROM users WHERE id = $1', [userId]))[0]?.settingsIndex;
        console.log(`[INFO/UserSettings] Fetched settings index for user ${userId}:`, userSettingsIndex);
        if (!userSettingsIndex)
            return new UserSettings_1();
        const settings = await UserSettings_1.findOne({ where: { index: userSettingsIndex } });
        if (!settings)
            return new UserSettings_1();
        return settings;
    }
};
exports.UserSettings = UserSettings;
tslib_1.__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)(),
    tslib_1.__metadata("design:type", String)
], UserSettings.prototype, "index", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    tslib_1.__metadata("design:type", Number)
], UserSettings.prototype, "afk_timeout", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    tslib_1.__metadata("design:type", Boolean)
], UserSettings.prototype, "allow_accessibility_detection", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    tslib_1.__metadata("design:type", Boolean)
], UserSettings.prototype, "animate_emoji", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    tslib_1.__metadata("design:type", Number)
], UserSettings.prototype, "animate_stickers", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    tslib_1.__metadata("design:type", Boolean)
], UserSettings.prototype, "contact_sync_enabled", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    tslib_1.__metadata("design:type", Boolean)
], UserSettings.prototype, "convert_emoticons", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true, type: "jsonb" }),
    tslib_1.__metadata("design:type", Object)
], UserSettings.prototype, "custom_status", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    tslib_1.__metadata("design:type", Boolean)
], UserSettings.prototype, "default_guilds_restricted", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    tslib_1.__metadata("design:type", Boolean)
], UserSettings.prototype, "detect_platform_accounts", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    tslib_1.__metadata("design:type", Boolean)
], UserSettings.prototype, "developer_mode", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    tslib_1.__metadata("design:type", Boolean)
], UserSettings.prototype, "disable_games_tab", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    tslib_1.__metadata("design:type", Boolean)
], UserSettings.prototype, "enable_tts_command", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    tslib_1.__metadata("design:type", Number)
], UserSettings.prototype, "explicit_content_filter", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    tslib_1.__metadata("design:type", Number)
], UserSettings.prototype, "friend_discovery_flags", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true, type: "jsonb" }),
    tslib_1.__metadata("design:type", Object)
], UserSettings.prototype, "friend_source_flags", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    tslib_1.__metadata("design:type", Boolean)
], UserSettings.prototype, "gateway_connected", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    tslib_1.__metadata("design:type", Boolean)
], UserSettings.prototype, "gif_auto_play", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true, type: "jsonb" }),
    tslib_1.__metadata("design:type", Array)
], UserSettings.prototype, "guild_folders", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true, type: "jsonb" }),
    tslib_1.__metadata("design:type", Array)
], UserSettings.prototype, "guild_positions", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    tslib_1.__metadata("design:type", Boolean)
], UserSettings.prototype, "inline_attachment_media", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    tslib_1.__metadata("design:type", Boolean)
], UserSettings.prototype, "inline_embed_media", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    tslib_1.__metadata("design:type", String)
], UserSettings.prototype, "locale", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    tslib_1.__metadata("design:type", Boolean)
], UserSettings.prototype, "message_display_compact", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    tslib_1.__metadata("design:type", Boolean)
], UserSettings.prototype, "native_phone_integration_enabled", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    tslib_1.__metadata("design:type", Boolean)
], UserSettings.prototype, "render_embeds", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    tslib_1.__metadata("design:type", Boolean)
], UserSettings.prototype, "render_reactions", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true, type: "jsonb" }),
    tslib_1.__metadata("design:type", Array)
], UserSettings.prototype, "restricted_guilds", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    tslib_1.__metadata("design:type", Boolean)
], UserSettings.prototype, "show_current_game", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    tslib_1.__metadata("design:type", String)
], UserSettings.prototype, "status", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    tslib_1.__metadata("design:type", Boolean)
], UserSettings.prototype, "stream_notifications_enabled", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    tslib_1.__metadata("design:type", String)
], UserSettings.prototype, "theme", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    tslib_1.__metadata("design:type", Number)
], UserSettings.prototype, "timezone_offset", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    tslib_1.__metadata("design:type", Boolean)
], UserSettings.prototype, "view_nsfw_guilds", void 0);
exports.UserSettings = UserSettings = UserSettings_1 = tslib_1.__decorate([
    (0, typeorm_1.Entity)({
        name: "user_settings",
    })
], UserSettings);
//# sourceMappingURL=UserSettings.js.map