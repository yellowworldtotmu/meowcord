import { Sticker } from "@spacebar/database";
import { E2eeEnvelope, Embed, MessageActivity, MessageComponent, PartialUser, Poll, PublicChannel, Snowflake, WebhookType } from "@spacebar/schemas";
import { PublicAttachment } from "./Attachments";
import { MentionIdList } from "./IdLists";
export declare enum MessageType {
    DEFAULT = 0,
    RECIPIENT_ADD = 1,
    RECIPIENT_REMOVE = 2,
    CALL = 3,
    CHANNEL_NAME_CHANGE = 4,
    CHANNEL_ICON_CHANGE = 5,
    CHANNEL_PINNED_MESSAGE = 6,
    GUILD_MEMBER_JOIN = 7,
    USER_PREMIUM_GUILD_SUBSCRIPTION = 8,
    USER_PREMIUM_GUILD_SUBSCRIPTION_TIER_1 = 9,
    USER_PREMIUM_GUILD_SUBSCRIPTION_TIER_2 = 10,
    USER_PREMIUM_GUILD_SUBSCRIPTION_TIER_3 = 11,
    CHANNEL_FOLLOW_ADD = 12,
    ACTION = 13,// /me messages
    GUILD_DISCOVERY_DISQUALIFIED = 14,
    GUILD_DISCOVERY_REQUALIFIED = 15,
    GUILD_DISCOVERY_GRACE_PERIOD_INITIAL_WARNING = 16,
    GUILD_DISCOVERY_GRACE_PERIOD_FINAL_WARNING = 17,
    THREAD_CREATED = 18,
    REPLY = 19,
    APPLICATION_COMMAND = 20,// application command or self command invocation
    THREAD_STARTER_MESSAGE = 21,
    GUILD_INVITE_REMINDER = 22,
    CONTEXT_MENU_COMMAND = 23,
    AUTO_MODERATION_ACTION = 24,
    ROLE_SUBSCRIPTION_PURCHASE = 25,
    INTERACTION_PREMIUM_UPSELL = 26,
    STAGE_START = 27,
    STAGE_END = 28,
    STAGE_SPEAKER = 29,
    STAGE_RAISE_HAND = 30,
    STAGE_TOPIC = 31,
    GUILD_APPLICATION_PREMIUM_SUBSCRIPTION = 32,
    PRIVATE_CHANNEL_INTEGRATION_ADDED = 33,// @deprecated
    PRIVATE_CHANNEL_INTEGRATION_REMOVED = 34,// @deprecated
    PREMIUM_REFERRAL = 35,
    GUILD_INCIDENT_ALERT_MODE_ENABLED = 36,
    GUILD_INCIDENT_ALERT_MODE_DISABLED = 37,
    GUILD_INCIDENT_REPORT_RAID = 38,
    GUILD_INCIDENT_REPORT_FALSE_ALARM = 39,
    GUILD_DEADCHAT_REVIVE_PROMPT = 40,
    CUSTOM_GIFT = 41,
    GUILD_GAMING_STATS_PROMPT = 42,
    POLL = 43,// @deprecated
    PURCHASE_NOTIFICATION = 44,
    VOICE_HANGOUT_INVITE = 45,// @deprecated
    POLL_RESULT = 46,
    CHANGELOG = 47,
    NITRO_NOTIFICATION = 48,
    CHANNEL_LINKED_TO_LOBBY = 49,
    GIFTING_PROMPT = 50,
    IN_GAME_MESSAGE_NUX = 51,
    GUILD_JOIN_REQUEST_ACCEPT_NOTIFICATION = 52,
    GUILD_JOIN_REQUEST_REJECT_NOTIFICATION = 53,
    GUILD_JOIN_REQUEST_WITHDRAWN_NOTIFICATION = 54,
    HD_STREAMING_UPGRADED = 55,
    CHAT_WALLPAPER_SET = 56,// @deprecated
    CHAT_WALLPAPER_REMOVE = 57,// @deprecated
    REPORT_TO_MOD_DELETED_MESSAGE = 58,
    REPORT_TO_MOD_TIMEOUT_USER = 59,
    REPORT_TO_MOD_KICK_USER = 60,
    REPORT_TO_MOD_BAN_USER = 61,
    REPORT_TO_MOD_CLOSED_REPORT = 62,
    EMOJI_ADDED = 63,
    E2EE_ENABLED = 1000,
    UNHANDLED = 255
}
/**
 * https://docs.discord.food/resources/message#partial-message-structure
 */
export interface PartialMessage {
    id: Snowflake;
    channel_id: string;
    type: MessageType;
    content: string;
    author: PartialUser;
    flags?: number;
    application_id?: string;
}
export interface Reaction {
    count: number;
    emoji: PartialEmoji;
    user_ids: Snowflake[];
    burst_user_ids?: Snowflake[];
    burst_colors?: string[];
}
export interface PublicReaction {
    count: number;
    count_details: {
        burst: number;
        normal: number;
    };
    emoji: PartialEmoji;
    me: boolean;
    me_burst: boolean;
    burst_colors: string[];
}
export type PartialEmoji = {
    /**
     * @maxLength 64
     */
    id?: string;
    /**
     * @maxLength 64
     */
    name: string;
    animated?: boolean;
} | {
    /**
     * @maxLength 64
     */
    id: string;
    /**
     * @maxLength 64
     */
    name?: string;
    animated?: boolean;
};
export interface AllowedMentions {
    /**
     * @maxItems 3
     */
    parse?: ("users" | "roles" | "everyone")[];
    roles?: MentionIdList;
    users?: MentionIdList;
    replied_user?: boolean;
}
export interface MessageSnapshot {
    message: {
        content: string;
        timestamp: Date;
        edited_timestamp?: Date | null;
        mentions: PartialUser[];
        mention_roles: Snowflake[];
        attachments?: PublicAttachment[];
        embeds: Embed[];
        type: MessageType;
        flags: number;
        components?: MessageComponent[];
        resolved?: object[];
        sticker_items?: Sticker[];
    };
}
export type PublicMessageListResponse = PublicMessage[];
export interface MessageCall {
    participants: Snowflake[];
    ended_timestamp: string | null;
}
export interface PublicMessage {
    id: Snowflake;
    channel_id: Snowflake;
    lobby_id?: Snowflake;
    author: PartialUser;
    content: string;
    timestamp: string;
    edited_timestamp: string | null;
    tts: boolean;
    mention_everyone: boolean;
    mentions: PartialUser[];
    mention_roles: Snowflake[];
    mention_channels?: PublicChannel[];
    attachments: PublicAttachment[];
    embeds: Embed[];
    reactions?: PublicReaction[];
    nonce?: number | string;
    pinned: boolean;
    webhook_id?: Snowflake;
    type: number;
    activity?: MessageActivity;
    application_id?: Snowflake;
    flags: number;
    message_reference?: MessageReference;
    referenced_message?: PublicMessage | null;
    message_snapshots?: MessageSnapshot[];
    call?: MessageCall;
    thread?: PublicChannel;
    components: MessageComponent[];
    stickers?: Sticker[];
    poll?: Poll;
    changelog_id?: Snowflake;
    potions?: Potion[];
    shared_client_theme?: SharedClientTheme;
    webhook: PublicMessageWebhook;
    encrypted?: E2eeEnvelope;
    soundboard_sounds?: MessageSoundboardSound[];
}
export interface MessageSoundboardSound {
    sound_id: string;
    name: string;
    volume: number;
    emoji_id: string | null;
    emoji_name: string | null;
    guild_id?: string;
    user_id?: string;
    available: boolean;
}
export interface PublicMessageWebhook {
    type: WebhookType;
    name: string;
    avatar: string;
    user_id: string;
    application_id: string;
    source_guild_id: string | undefined;
    source_channel_id: string;
}
export interface SharedClientTheme {
    colors: string[];
    gradient_angle: number;
    base_mix: number;
    base_theme?: ClientBaseThemeType;
}
export declare enum ClientBaseThemeType {
    DARK = 1,
    LIGHT = 2,
    DARKER = 3,
    MIDNIGHT = 4
}
export interface Potion {
    used_by: Snowflake;
    type: PotionType;
    emoji: PartialEmoji[];
    created_at: string;
}
export declare enum PotionType {
    CONFETTI = 0
}
export interface MessageReferenceIds {
    /**
     * @maxLength 64
     */
    message_id?: string;
    /**
     * @maxLength 64
     */
    channel_id?: string;
    /**
     * @maxLength 64
     */
    guild_id?: string;
}
export interface MessageReference extends MessageReferenceIds {
    fail_if_not_exists?: boolean;
    type?: MessageReferenceType;
}
export declare enum MessageReferenceType {
    DEFAULT = 0,
    FORWARD = 1
}
//# sourceMappingURL=Message.d.ts.map