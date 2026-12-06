import { Channel, ThreadMember, ThreadMemberFlags } from "@spacebar/database";
import { ChannelType } from "@spacebar/schemas";
export declare const THREAD_TYPES: ChannelType[];
export declare const AUTO_ARCHIVE_DURATIONS: number[];
export declare const AUTO_ARCHIVE_DURATION_ERROR: {
    code: string;
    message: string;
};
export declare const threadAuditState: (channel: Channel) => {
    name: string | undefined;
    type: ChannelType;
    archived: boolean | undefined;
    locked: boolean | undefined;
    auto_archive_duration: number | undefined;
    invitable: boolean | undefined;
    rate_limit_per_user: number | undefined;
    flags: number;
    applied_tags: string[] | undefined;
};
export interface CreateThreadOptions {
    parent: Channel;
    user_id: string;
    name: string;
    type: ChannelType;
    id?: string;
    auto_archive_duration?: number;
    rate_limit_per_user?: number;
    invitable?: boolean;
    applied_tags?: string[];
    reason?: string | string[];
}
export declare function createThread(opts: CreateThreadOptions): Promise<{
    thread: Channel;
    member: ThreadMember;
}>;
export declare function emitThreadUpdate(thread: Channel): Promise<void>;
export declare function setThreadArchived(thread: Channel, archived: boolean): Promise<void>;
export declare function onThreadMessage(thread: Channel, user_id: string, mentioned_ids?: string[]): Promise<void>;
export declare function archiveInactiveThreads(until?: number): Promise<void>;
export declare function startThreadArchiver(): NodeJS.Timeout | undefined;
export declare function threadSearchExtras(threads: Channel[], user_id: string): Promise<{
    members: never[];
    first_messages: never[];
    most_recent_messages: never[];
    owners: Map<string, unknown>;
} | {
    members: {
        id: string;
        user_id: string;
        join_timestamp: string;
        flags: ThreadMemberFlags;
        muted: boolean;
        mute_config: import("@spacebar/database").ThreadMemberMuteConfig | null;
        member?: import("@spacebar/schemas").PublicMember | undefined;
    }[];
    first_messages: import("@spacebar/schemas").PublicMessage[];
    most_recent_messages: import("@spacebar/schemas").PublicMessage[];
    owners: Map<string, {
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
        avatar_decoration_data?: import("@spacebar/schemas").AvatarDecorationData;
        display_name_styles?: import("@spacebar/schemas").DisplayNameStyle;
        collectibles?: import("@spacebar/schemas").Collectibles;
        flags: number;
        roles: string[];
    }>;
}>;
//# sourceMappingURL=Thread.d.ts.map