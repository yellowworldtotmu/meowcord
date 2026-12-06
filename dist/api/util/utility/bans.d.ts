export declare const MAX_BAN_DELETE_SECONDS = 604800;
export declare function banDeleteSeconds(body: {
    delete_message_seconds?: unknown;
    delete_message_days?: unknown;
}): number;
export declare function bannableUsers(guild_id: string, actor_id: string, target_ids: string[]): Promise<string[]>;
export declare function assertOutranks(guild_id: string, actor_id: string, target_id: string): Promise<void>;
export declare function banHierarchy(guild_id: string, actor_id: string): Promise<(target_id: string) => Promise<boolean>>;
export declare function banUsers(opts: {
    guild_id: string;
    user_ids: string[];
    executor_id: string;
    reason?: string;
    delete_message_seconds: number;
    ip?: string;
}): Promise<{
    banned: string[];
    unknown: string[];
}>;
export declare function banUser(opts: {
    guild_id: string;
    user_id: string;
    executor_id: string;
    reason?: string;
    delete_message_seconds: number;
    ip?: string;
}): Promise<boolean>;
//# sourceMappingURL=bans.d.ts.map