import { EntityManager } from "typeorm";
import { AvatarDecorationData, Collectibles, DisplayNameStyle, ProfileCollectible, PublicMember, UserGuildSettings } from "@spacebar/schemas";
import { BaseClassWithoutId } from "./BaseClass";
import { Guild } from "./Guild";
import { Role } from "./Role";
import { User } from "./User";
export declare const MemberPrivateProjection: (keyof Member)[];
export declare class Member extends BaseClassWithoutId {
    index: string;
    id: string;
    user: User;
    guild_id: string;
    guild: Guild;
    nick?: string;
    roles: Role[];
    joined_at: Date;
    premium_since?: number;
    deaf: boolean;
    mute: boolean;
    pending: boolean;
    source_invite_code?: string | null;
    join_source_type?: number | null;
    inviter_id?: string | null;
    onboarding_responses?: {
        onboarding_responses: string[];
        onboarding_prompts_seen: Record<string, number>;
        onboarding_responses_seen: Record<string, number>;
    } | null;
    completed_new_member_actions?: string[] | null;
    settings: UserGuildSettings;
    last_message_id?: string;
    /**
    @JoinColumn({ name: "id" })
    @ManyToOne(() => User, {
        onDelete: "DO NOTHING",
    // do not auto-kick force-joined members just because their joiners left the server
    }) **/
    joined_by: string;
    avatar?: string;
    banner: string;
    bio: string;
    theme_colors?: number[];
    pronouns?: string;
    communication_disabled_until: Date | null;
    unusual_dm_activity_until?: Date | null;
    avatar_decoration_data?: AvatarDecorationData;
    display_name_styles?: DisplayNameStyle;
    collectibles?: Collectibles;
    profile_collectibles?: ProfileCollectible[] | null;
    flags: number;
    validate(): void;
    static attachRoles<T extends Member>(members: T[], known?: Role[]): Promise<T[]>;
    static IsInGuildOrFail(user_id: string, guild_id: string): Promise<void>;
    static removeFromGuild(user_id: string, guild_id: string): Promise<void>;
    static addRole(user_id: string, guild_id: string, role_id: string): Promise<void>;
    static removeRole(user_id: string, guild_id: string, role_id: string): Promise<void>;
    static changeNickname(user_id: string, guild_id: string, nickname: string): Promise<void>;
    static addToGuild(user_id: string, guild_id: string, isRegistration?: boolean, source?: {
        source_invite_code?: string | null;
        join_source_type?: number;
        inviter_id?: string | null;
        pending?: boolean;
    }): Promise<void>;
    static advanceLastMessage(id: string, guild_id: string, message_id: string, manager?: EntityManager): Promise<import("typeorm").UpdateResult>;
    toPublicMember(): PublicMember;
    static updateGuildSettings(user_id: string, guild_id: string | null, body: Partial<UserGuildSettings>): Promise<{
        mobile_push: boolean;
        mute_config: import("@spacebar/schemas").MuteConfig | null;
        muted: boolean;
        suppress_everyone: boolean;
        suppress_roles: boolean;
        version: number;
        flags: number;
        mute_scheduled_events: boolean;
        hide_muted_channels: boolean;
        notify_highlights: 0;
        guild_id: string | null;
        message_notifications: number;
        channel_overrides: {
            message_notifications: number;
            mute_config: import("@spacebar/schemas").MuteConfig | null;
            muted: boolean;
            collapsed?: boolean;
            flags?: number;
            channel_id: string;
        }[];
    }>;
    toSupplementalMember(): {
        member: {
            user: import("@spacebar/schemas").PublicUser;
            id: string;
            guild_id: string;
            nick?: string;
            joined_at: Date;
            premium_since?: number;
            deaf: boolean;
            mute: boolean;
            pending: boolean;
            avatar?: string;
            banner: string;
            bio: string;
            theme_colors?: number[];
            pronouns?: string;
            communication_disabled_until: Date | null;
            unusual_dm_activity_until?: Date | null;
            avatar_decoration_data?: AvatarDecorationData;
            display_name_styles?: DisplayNameStyle;
            collectibles?: Collectibles;
            flags: number;
            roles: string[];
        };
        source_invite_code: string | null;
        join_source_type: number;
        inviter_id: string | null;
        integration_type: null;
    };
}
export declare const userGuildSettingsEntry: (settings: UserGuildSettings, guild_id?: string | null, guild_default_level?: number) => {
    mobile_push: boolean;
    mute_config: import("@spacebar/schemas").MuteConfig | null;
    muted: boolean;
    suppress_everyone: boolean;
    suppress_roles: boolean;
    version: number;
    flags: number;
    mute_scheduled_events: boolean;
    hide_muted_channels: boolean;
    notify_highlights: 0;
    guild_id: string | null;
    message_notifications: number;
    channel_overrides: {
        message_notifications: number;
        mute_config: import("@spacebar/schemas").MuteConfig | null;
        muted: boolean;
        collapsed?: boolean;
        flags?: number;
        channel_id: string;
    }[];
};
//# sourceMappingURL=Member.d.ts.map