import { Guild, Member, Message, User } from "@spacebar/database";
import { Embed, MessageType } from "@spacebar/schemas";
export declare function joinThresholdScale(guild_id: string, now: number, windowMs: number, memberCount: number, joinThreshold: number): number;
export declare function emitMemberUpdate(guild_id: string, user_id: string): Promise<void>;
export declare function postGuildSystemMessage(opts: {
    guild_id: string;
    channel_id: string;
    author: User;
    type: MessageType;
    content?: string;
    embeds?: Embed[];
}): Promise<Message | null>;
export declare const safetyChannelId: (guild: Pick<Guild, "safety_alerts_channel_id" | "public_updates_channel_id">) => string | null;
export declare function recordGuildJoin(guild_id: string, user_id?: string, invite?: string | null): Promise<void>;
export declare function recordGuildMemberDm(guild_ids: string[], sender: string, recipient: string): Promise<void>;
export declare function mentionRaidActive(guild_id: string): boolean;
export declare function clearMentionRaid(guild_id: string, user_id?: string): Promise<void>;
export declare function resolveGuildRaid(guild_id: string, user_id?: string): Promise<void>;
export declare function recordMentionSpam(guild_id: string, user_id: string): Promise<void>;
export declare function restoreRaidState(): Promise<void>;
export declare function assertGuildVerification(guild_id: string, user_id: string, known?: {
    guild?: Guild;
    member?: Member;
    user_id?: string;
}): Promise<void>;
export declare function applyExplicitContentFilter(message: {
    id: string;
    author_id?: string | null;
    guild_id?: string | null;
    channel_id?: string | null;
    attachments?: {
        filename?: string;
        description?: string;
        title?: string;
        content_type?: string;
        flags?: number;
    }[];
}, channel: {
    nsfw?: boolean;
    guild_id?: string | null;
}, hasRoles: boolean, hashes?: (string | null)[]): Promise<number>;
export declare function assertCanInteract(guild_id: string, user_id: string): Promise<void>;
//# sourceMappingURL=safety.d.ts.map