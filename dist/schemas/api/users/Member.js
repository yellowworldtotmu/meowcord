"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.PublicMemberProjection = exports.DefaultUserGuildSettings = void 0;
exports.DefaultUserGuildSettings = {
    channel_overrides: null,
    message_notifications: 3,
    flags: 0,
    hide_muted_channels: false,
    mobile_push: true,
    mute_config: null,
    mute_scheduled_events: false,
    muted: false,
    notify_highlights: 0,
    suppress_everyone: false,
    suppress_roles: false,
    version: 453, // ?
    guild_id: null,
};
exports.PublicMemberProjection = [
    "id",
    "guild_id",
    "nick",
    "roles",
    "joined_at",
    "pending",
    "deaf",
    "mute",
    "premium_since",
    "avatar",
    "banner",
    "bio",
    "theme_colors",
    "pronouns",
    "communication_disabled_until",
    "unusual_dm_activity_until",
    "flags",
    "avatar_decoration_data",
    "collectibles",
    "display_name_styles",
];
//# sourceMappingURL=Member.js.map