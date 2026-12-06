"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AuditLogEvents = void 0;
var AuditLogEvents;
(function (AuditLogEvents) {
    AuditLogEvents[AuditLogEvents["ADMIN_USER_CUSTOMIZATION"] = 2000] = "ADMIN_USER_CUSTOMIZATION";
    AuditLogEvents[AuditLogEvents["ADMIN_OFFICIAL_MESSAGE_SEND"] = 2001] = "ADMIN_OFFICIAL_MESSAGE_SEND";
    AuditLogEvents[AuditLogEvents["ADMIN_STAFF_ACTION"] = 2002] = "ADMIN_STAFF_ACTION";
    AuditLogEvents[AuditLogEvents["ADMIN_STAFF_ROLE_CREATE"] = 2003] = "ADMIN_STAFF_ROLE_CREATE";
    AuditLogEvents[AuditLogEvents["ADMIN_STAFF_ROLE_UPDATE"] = 2004] = "ADMIN_STAFF_ROLE_UPDATE";
    AuditLogEvents[AuditLogEvents["ADMIN_STAFF_ROLE_DELETE"] = 2005] = "ADMIN_STAFF_ROLE_DELETE";
    AuditLogEvents[AuditLogEvents["ADMIN_STAFF_ROLE_ASSIGN"] = 2006] = "ADMIN_STAFF_ROLE_ASSIGN";
    AuditLogEvents[AuditLogEvents["ADMIN_STAFF_ROLE_REMOVE"] = 2007] = "ADMIN_STAFF_ROLE_REMOVE";
    // guild level
    AuditLogEvents[AuditLogEvents["GUILD_UPDATE"] = 1] = "GUILD_UPDATE";
    // channels
    AuditLogEvents[AuditLogEvents["CHANNEL_CREATE"] = 10] = "CHANNEL_CREATE";
    AuditLogEvents[AuditLogEvents["CHANNEL_UPDATE"] = 11] = "CHANNEL_UPDATE";
    AuditLogEvents[AuditLogEvents["CHANNEL_DELETE"] = 12] = "CHANNEL_DELETE";
    // permission overrides
    AuditLogEvents[AuditLogEvents["CHANNEL_OVERWRITE_CREATE"] = 13] = "CHANNEL_OVERWRITE_CREATE";
    AuditLogEvents[AuditLogEvents["CHANNEL_OVERWRITE_UPDATE"] = 14] = "CHANNEL_OVERWRITE_UPDATE";
    AuditLogEvents[AuditLogEvents["CHANNEL_OVERWRITE_DELETE"] = 15] = "CHANNEL_OVERWRITE_DELETE";
    // kick and ban
    AuditLogEvents[AuditLogEvents["MEMBER_KICK"] = 20] = "MEMBER_KICK";
    AuditLogEvents[AuditLogEvents["MEMBER_PRUNE"] = 21] = "MEMBER_PRUNE";
    AuditLogEvents[AuditLogEvents["MEMBER_BAN_ADD"] = 22] = "MEMBER_BAN_ADD";
    AuditLogEvents[AuditLogEvents["MEMBER_BAN_REMOVE"] = 23] = "MEMBER_BAN_REMOVE";
    // member updates
    AuditLogEvents[AuditLogEvents["MEMBER_UPDATE"] = 24] = "MEMBER_UPDATE";
    AuditLogEvents[AuditLogEvents["MEMBER_ROLE_UPDATE"] = 25] = "MEMBER_ROLE_UPDATE";
    AuditLogEvents[AuditLogEvents["MEMBER_MOVE"] = 26] = "MEMBER_MOVE";
    AuditLogEvents[AuditLogEvents["MEMBER_DISCONNECT"] = 27] = "MEMBER_DISCONNECT";
    AuditLogEvents[AuditLogEvents["BOT_ADD"] = 28] = "BOT_ADD";
    // roles
    AuditLogEvents[AuditLogEvents["ROLE_CREATE"] = 30] = "ROLE_CREATE";
    AuditLogEvents[AuditLogEvents["ROLE_UPDATE"] = 31] = "ROLE_UPDATE";
    AuditLogEvents[AuditLogEvents["ROLE_DELETE"] = 32] = "ROLE_DELETE";
    // invites
    AuditLogEvents[AuditLogEvents["INVITE_CREATE"] = 40] = "INVITE_CREATE";
    AuditLogEvents[AuditLogEvents["INVITE_UPDATE"] = 41] = "INVITE_UPDATE";
    AuditLogEvents[AuditLogEvents["INVITE_DELETE"] = 42] = "INVITE_DELETE";
    // webhooks
    AuditLogEvents[AuditLogEvents["WEBHOOK_CREATE"] = 50] = "WEBHOOK_CREATE";
    AuditLogEvents[AuditLogEvents["WEBHOOK_UPDATE"] = 51] = "WEBHOOK_UPDATE";
    AuditLogEvents[AuditLogEvents["WEBHOOK_DELETE"] = 52] = "WEBHOOK_DELETE";
    // custom emojis
    AuditLogEvents[AuditLogEvents["EMOJI_CREATE"] = 60] = "EMOJI_CREATE";
    AuditLogEvents[AuditLogEvents["EMOJI_UPDATE"] = 61] = "EMOJI_UPDATE";
    AuditLogEvents[AuditLogEvents["EMOJI_DELETE"] = 62] = "EMOJI_DELETE";
    // deletion
    AuditLogEvents[AuditLogEvents["MESSAGE_DELETE"] = 72] = "MESSAGE_DELETE";
    AuditLogEvents[AuditLogEvents["MESSAGE_BULK_DELETE"] = 73] = "MESSAGE_BULK_DELETE";
    // pinning
    AuditLogEvents[AuditLogEvents["MESSAGE_PIN"] = 74] = "MESSAGE_PIN";
    AuditLogEvents[AuditLogEvents["MESSAGE_UNPIN"] = 75] = "MESSAGE_UNPIN";
    // integrations
    AuditLogEvents[AuditLogEvents["INTEGRATION_CREATE"] = 80] = "INTEGRATION_CREATE";
    AuditLogEvents[AuditLogEvents["INTEGRATION_UPDATE"] = 81] = "INTEGRATION_UPDATE";
    AuditLogEvents[AuditLogEvents["INTEGRATION_DELETE"] = 82] = "INTEGRATION_DELETE";
    // stage actions
    AuditLogEvents[AuditLogEvents["STAGE_INSTANCE_CREATE"] = 83] = "STAGE_INSTANCE_CREATE";
    AuditLogEvents[AuditLogEvents["STAGE_INSTANCE_UPDATE"] = 84] = "STAGE_INSTANCE_UPDATE";
    AuditLogEvents[AuditLogEvents["STAGE_INSTANCE_DELETE"] = 85] = "STAGE_INSTANCE_DELETE";
    // stickers
    AuditLogEvents[AuditLogEvents["STICKER_CREATE"] = 90] = "STICKER_CREATE";
    AuditLogEvents[AuditLogEvents["STICKER_UPDATE"] = 91] = "STICKER_UPDATE";
    AuditLogEvents[AuditLogEvents["STICKER_DELETE"] = 92] = "STICKER_DELETE";
    // scheduled events
    AuditLogEvents[AuditLogEvents["GUILD_SCHEDULED_EVENT_CREATE"] = 100] = "GUILD_SCHEDULED_EVENT_CREATE";
    AuditLogEvents[AuditLogEvents["GUILD_SCHEDULED_EVENT_UPDATE"] = 101] = "GUILD_SCHEDULED_EVENT_UPDATE";
    AuditLogEvents[AuditLogEvents["GUILD_SCHEDULED_EVENT_DELETE"] = 102] = "GUILD_SCHEDULED_EVENT_DELETE";
    // threads
    AuditLogEvents[AuditLogEvents["THREAD_CREATE"] = 110] = "THREAD_CREATE";
    AuditLogEvents[AuditLogEvents["THREAD_UPDATE"] = 111] = "THREAD_UPDATE";
    AuditLogEvents[AuditLogEvents["THREAD_DELETE"] = 112] = "THREAD_DELETE";
    // application commands
    AuditLogEvents[AuditLogEvents["APPLICATION_COMMAND_PERMISSION_UPDATE"] = 121] = "APPLICATION_COMMAND_PERMISSION_UPDATE";
    // soundboard
    AuditLogEvents[AuditLogEvents["SOUNDBOARD_SOUND_CREATE"] = 130] = "SOUNDBOARD_SOUND_CREATE";
    AuditLogEvents[AuditLogEvents["SOUNDBOARD_SOUND_UPDATE"] = 131] = "SOUNDBOARD_SOUND_UPDATE";
    AuditLogEvents[AuditLogEvents["SOUNDBOARD_SOUND_DELETE"] = 132] = "SOUNDBOARD_SOUND_DELETE";
    // automod
    AuditLogEvents[AuditLogEvents["AUTO_MODERATION_RULE_CREATE"] = 140] = "AUTO_MODERATION_RULE_CREATE";
    AuditLogEvents[AuditLogEvents["AUTO_MODERATION_RULE_UPDATE"] = 141] = "AUTO_MODERATION_RULE_UPDATE";
    AuditLogEvents[AuditLogEvents["AUTO_MODERATION_RULE_DELETE"] = 142] = "AUTO_MODERATION_RULE_DELETE";
    AuditLogEvents[AuditLogEvents["AUTO_MODERATION_BLOCK_MESSAGE"] = 143] = "AUTO_MODERATION_BLOCK_MESSAGE";
    AuditLogEvents[AuditLogEvents["AUTO_MODERATION_FLAG_TO_CHANNEL"] = 144] = "AUTO_MODERATION_FLAG_TO_CHANNEL";
    AuditLogEvents[AuditLogEvents["AUTO_MODERATION_USER_COMMUNICATION_DISABLE"] = 145] = "AUTO_MODERATION_USER_COMMUNICATION_DISABLE";
    AuditLogEvents[AuditLogEvents["AUTO_MODERATION_QUARANTINE_USER"] = 146] = "AUTO_MODERATION_QUARANTINE_USER";
    // creator monetization
    AuditLogEvents[AuditLogEvents["CREATOR_MONETIZATION_REQUEST_CREATED"] = 150] = "CREATOR_MONETIZATION_REQUEST_CREATED";
    AuditLogEvents[AuditLogEvents["CREATOR_MONETIZATION_TERMS_ACCEPTED"] = 151] = "CREATOR_MONETIZATION_TERMS_ACCEPTED";
    // onboarding
    AuditLogEvents[AuditLogEvents["ONBOARDING_PROMPT_CREATE"] = 163] = "ONBOARDING_PROMPT_CREATE";
    AuditLogEvents[AuditLogEvents["ONBOARDING_PROMPT_UPDATE"] = 164] = "ONBOARDING_PROMPT_UPDATE";
    AuditLogEvents[AuditLogEvents["ONBOARDING_PROMPT_DELETE"] = 165] = "ONBOARDING_PROMPT_DELETE";
    AuditLogEvents[AuditLogEvents["ONBOARDING_CREATE"] = 166] = "ONBOARDING_CREATE";
    AuditLogEvents[AuditLogEvents["ONBOARDING_UPDATE"] = 167] = "ONBOARDING_UPDATE";
    // guild home
    AuditLogEvents[AuditLogEvents["GUILD_HOME_FEATURE_ITEM"] = 171] = "GUILD_HOME_FEATURE_ITEM";
    AuditLogEvents[AuditLogEvents["GUILD_HOME_REMOVE_ITEM"] = 172] = "GUILD_HOME_REMOVE_ITEM";
    // ??
    AuditLogEvents[AuditLogEvents["HARMFUL_LINKS_BLOCKED_MESSAGE"] = 180] = "HARMFUL_LINKS_BLOCKED_MESSAGE";
    // new member welcome
    AuditLogEvents[AuditLogEvents["HOME_SETTINGS_CREATE"] = 190] = "HOME_SETTINGS_CREATE";
    AuditLogEvents[AuditLogEvents["HOME_SETTINGS_UPDATE"] = 191] = "HOME_SETTINGS_UPDATE";
    // voice channel status
    AuditLogEvents[AuditLogEvents["VOICE_CHANNEL_STATUS_CREATE"] = 192] = "VOICE_CHANNEL_STATUS_CREATE";
    AuditLogEvents[AuditLogEvents["VOICE_CHANNEL_STATUS_DELETE"] = 193] = "VOICE_CHANNEL_STATUS_DELETE";
    // ??
    AuditLogEvents[AuditLogEvents["CLYDE_AI_PROFILE_UPDATE"] = 194] = "CLYDE_AI_PROFILE_UPDATE";
    // guild scheduled event exceptions
    AuditLogEvents[AuditLogEvents["GUILD_SCHEDULED_EVENT_EXCEPTION_CREATE"] = 200] = "GUILD_SCHEDULED_EVENT_EXCEPTION_CREATE";
    AuditLogEvents[AuditLogEvents["GUILD_SCHEDULED_EVENT_EXCEPTION_UPDATE"] = 201] = "GUILD_SCHEDULED_EVENT_EXCEPTION_UPDATE";
    AuditLogEvents[AuditLogEvents["GUILD_SCHEDULED_EVENT_EXCEPTION_DELETE"] = 202] = "GUILD_SCHEDULED_EVENT_EXCEPTION_DELETE";
    // member verification
    AuditLogEvents[AuditLogEvents["GUILD_MEMBER_VERIFICATION_UPDATE"] = 210] = "GUILD_MEMBER_VERIFICATION_UPDATE";
    // ??
    AuditLogEvents[AuditLogEvents["GUILD_PROFILE_UPDATE"] = 211] = "GUILD_PROFILE_UPDATE";
    AuditLogEvents[AuditLogEvents["GUILD_MIGRATE_PIN_PERMISSION"] = 212] = "GUILD_MIGRATE_PIN_PERMISSION";
    AuditLogEvents[AuditLogEvents["GUILD_MIGRATE_BYPASS_SLOWMODE_PERMISSION"] = 213] = "GUILD_MIGRATE_BYPASS_SLOWMODE_PERMISSION";
})(AuditLogEvents || (exports.AuditLogEvents = AuditLogEvents = {}));
//# sourceMappingURL=AuditLog.js.map