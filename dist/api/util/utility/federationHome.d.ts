import { Guild } from "@spacebar/database";
export declare const JOIN_REQUEST_TIMEOUT = 20000;
export declare const JOIN_DEADLINE = 28000;
export declare const remoteFailure: (error: unknown) => {
    status: number;
    body: {
        code: number;
        message: string;
        meowcord_code: string;
    };
} | {
    status: number;
    body: {
        meowcord_code?: undefined;
        code: number;
        message: string;
    };
};
export declare function withDeadline<T>(work: Promise<T>, ms: number, late: () => Error): Promise<Awaited<T>>;
export declare function previewRemoteInvite(user_id: string, instance: string, code: string): Promise<{
    status: number;
    body: {} | null;
}>;
export declare function joinRemoteInvite(user_id: string, instance: string, code: string): Promise<{
    status: number;
    body: {
        code: number;
        message: string;
        meowcord_code: string;
    };
} | {
    status: number;
    body: {
        meowcord_code?: undefined;
        code: number;
        message: string;
    };
} | {
    status: number;
    body: {
        new_member: boolean;
        meowcord_pending: boolean;
    };
} | {
    status: number;
    body: {
        guild_id: string;
        new_member: boolean;
        meowcord_guild?: {
            federated_instance?: string;
            application_command_counts?: {
                1: number;
                2: number;
                3: number;
            };
            channels: import("@spacebar/database").Channel[];
            data_mode: string;
            emojis: import("@spacebar/database").Emoji[];
            id: string;
            large: boolean | undefined;
            lazy: boolean;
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
                theme?: import("../../../schemas").GuildTheme | null;
            };
            roles: import("@spacebar/database").Role[];
            stickers: import("@spacebar/database").Sticker[];
            version: number;
            unavailable: boolean;
            partial_updates?: import("@spacebar/util").GuildPartialUpdates;
            members: import("../../../schemas").PublicMember[];
            member_count: number | undefined;
            guild_hashes: {};
            guild_scheduled_events: never[];
            joined_at: Date;
            presences: never[];
            stage_instances: never[];
            threads: never[];
            embedded_activities: never[];
            voice_states: import("../../../schemas").PublicVoiceState[];
        } | undefined;
    };
}>;
//# sourceMappingURL=federationHome.d.ts.map