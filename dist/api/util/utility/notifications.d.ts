import { Channel } from "@spacebar/database";
import { UserGuildSettings } from "@spacebar/schemas";
export interface AudienceMember {
    id: string;
    roles: string[];
    settings: Partial<UserGuildSettings> | null;
}
export interface MentionTarget {
    channel: Channel;
    author_id?: string;
    user_ids: string[];
    role_ids: string[];
    everyone: boolean;
    here: boolean;
}
export declare const loadAudienceMembers: (guild_id: string, filter: {
    all: boolean;
    ids: string[];
    roles: string[];
}) => Promise<AudienceMember[]>;
export declare function channelViewChecker(channel: Channel): Promise<(member: AudienceMember) => boolean>;
export declare function usersBlocking(author_id: string | undefined, ids: string[]): Promise<Set<string>>;
export declare function onlineUsers(ids: string[]): Promise<Set<string>>;
export declare function threadMemberIds(thread_id: string): Promise<Set<string>>;
export declare function getMentionedUsers(target: MentionTarget): Promise<Set<string>>;
export declare function fillReadStates(channel_id: string, user_ids: Iterable<string>): Promise<string[]>;
export declare function addMentions(channel_id: string, user_ids: Iterable<string>): Promise<void>;
export interface PushMessage {
    id: string;
    channel_id: string;
    guild_id?: string | null;
    author?: {
        id: string;
        username: string;
        global_name?: string | null;
        avatar?: string | null;
    };
    member?: {
        nick?: string | null;
    } | null;
    content?: string;
    flags?: number | string;
    mentions?: {
        id: string;
        username: string;
        global_name?: string | null;
    }[];
    mention_roles?: string[];
    mention_everyone?: boolean;
    attachments?: unknown[];
    embeds?: unknown[];
    sticker_items?: {
        name: string;
    }[];
}
export declare function dispatchMessagePush(message: PushMessage, only?: string[]): Promise<void>;
//# sourceMappingURL=notifications.d.ts.map