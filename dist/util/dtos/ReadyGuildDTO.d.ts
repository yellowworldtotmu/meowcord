import { Channel, Emoji, Guild, Role, Sticker } from "../../database/entities";
import { ChannelOverride, ChannelType, GuildTheme, PublicMember, PublicUser, UserGuildSettings } from "@spacebar/schemas";
export type ReadyUserGuildSettingsEntries = Omit<UserGuildSettings, "channel_overrides"> & {
    channel_overrides: (ChannelOverride & {
        channel_id: string;
    })[];
};
export interface ReadyPrivateChannel {
    id: string;
    flags: number;
    is_spam: boolean;
    last_message_id?: string;
    recipients: PublicUser[];
    type: ChannelType.DM | ChannelType.GROUP_DM;
}
export type GuildOrUnavailable = {
    id: string;
    unavailable: boolean;
} | (Guild & {
    joined_at?: Date;
    unavailable: undefined;
    threads: Channel[];
});
export interface IReadyGuildDTO {
    federated_instance?: string;
    application_command_counts?: {
        1: number;
        2: number;
        3: number;
    };
    channels: Channel[];
    data_mode: string;
    emojis: Emoji[];
    guild_scheduled_events: unknown[];
    id: string;
    large: boolean | undefined;
    lazy: boolean;
    member_count: number | undefined;
    members: PublicMember[];
    premium_subscription_count: number | undefined;
    properties: {
        name: string;
        description?: string | null;
        icon?: string | null;
        splash?: string | null;
        banner?: string | null;
        features: string[];
        preferred_locale?: string | null;
        owner_id?: string | null;
        application_id?: string | null;
        afk_channel_id?: string | null;
        afk_timeout: number | undefined;
        system_channel_id?: string | null;
        verification_level: number | undefined;
        explicit_content_filter: number | undefined;
        default_message_notifications: number | undefined;
        mfa_level: number | undefined;
        vanity_url_code?: string | null;
        premium_tier: number | undefined;
        premium_progress_bar_enabled: boolean;
        incidents_data: unknown | null;
        system_channel_flags: number | undefined;
        discovery_splash?: string | null;
        rules_channel_id?: string | null;
        public_updates_channel_id?: string | null;
        max_video_channel_users: number | undefined;
        max_members: number | undefined;
        nsfw_level: number | undefined;
        hub_type?: unknown | null;
        home_header: null;
        latest_onboarding_question_id: null;
        safety_alerts_channel_id: string | null;
        max_stage_video_channel_users: 50;
        nsfw: boolean;
        id: string;
        premium_features?: Guild["premium_features"];
        profile?: {
            tag: string;
            badge: string | null;
        } | null;
        theme?: GuildTheme | null;
    };
    roles: Role[];
    stage_instances: unknown[];
    stickers: Sticker[];
    threads: unknown[];
    version: number;
    guild_hashes: unknown;
    unavailable: boolean;
    partial_updates?: GuildPartialUpdates;
}
export interface GuildPartialUpdates {
    channels: Channel[];
    roles: Role[];
    emojis: Emoji[];
    stickers: Sticker[];
    deleted_channel_ids: string[];
    deleted_role_ids: string[];
    deleted_emoji_ids: string[];
    deleted_sticker_ids: string[];
}
export type GuildEntityDelete = {
    entity_type: number;
    entity_id: string;
    version: string;
};
export declare const GUILD_VERSION_HORIZON: number;
export declare class ReadyGuildDTO implements IReadyGuildDTO {
    federated_instance?: string;
    application_command_counts?: {
        1: number;
        2: number;
        3: number;
    };
    channels: Channel[];
    data_mode: string;
    emojis: Emoji[];
    guild_scheduled_events: unknown[];
    id: string;
    large: boolean | undefined;
    lazy: boolean;
    member_count: number | undefined;
    members: PublicMember[];
    premium_subscription_count: number | undefined;
    properties: {
        name: string;
        description?: string | null;
        icon?: string | null;
        splash?: string | null;
        banner?: string | null;
        features: string[];
        preferred_locale?: string | null;
        owner_id?: string | null;
        application_id?: string | null;
        afk_channel_id?: string | null;
        afk_timeout: number | undefined;
        system_channel_id?: string | null;
        verification_level: number | undefined;
        explicit_content_filter: number | undefined;
        default_message_notifications: number | undefined;
        mfa_level: number | undefined;
        vanity_url_code?: string | null;
        premium_tier: number | undefined;
        premium_progress_bar_enabled: boolean;
        incidents_data: unknown | null;
        system_channel_flags: number | undefined;
        discovery_splash?: string | null;
        rules_channel_id?: string | null;
        public_updates_channel_id?: string | null;
        max_video_channel_users: number | undefined;
        max_members: number | undefined;
        nsfw_level: number | undefined;
        hub_type?: unknown | null;
        home_header: null;
        latest_onboarding_question_id: null;
        safety_alerts_channel_id: string | null;
        max_stage_video_channel_users: 50;
        nsfw: boolean;
        id: string;
        premium_features?: Guild["premium_features"];
        profile?: {
            tag: string;
            badge: string | null;
        } | null;
        theme?: GuildTheme | null;
    };
    roles: Role[];
    stage_instances: unknown[];
    stickers: Sticker[];
    threads: unknown[];
    version: number;
    guild_hashes: unknown;
    unavailable: boolean;
    joined_at: Date;
    partial_updates?: GuildPartialUpdates;
    constructor(guild: GuildOrUnavailable, sync?: {
        version: number;
        deletes: GuildEntityDelete[];
    });
    toJSON(): IReadyGuildDTO;
}
//# sourceMappingURL=ReadyGuildDTO.d.ts.map