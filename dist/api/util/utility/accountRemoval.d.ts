export declare const BULK_ACCOUNT_LIMIT = 500;
export declare const BULK_ACCOUNT_BATCH = 50;
export declare const MESSAGE_DELETE_BATCH = 500;
export type BulkAccountAction = "delete" | "disable";
export declare function endUserSessions(user_ids: string[], origin: string): Promise<number>;
export declare function deleteAuthoredMessages(author_ids: string[]): Promise<number>;
export declare function removeAccount(user_id: string, opts: {
    actor_id: string;
    reason?: string;
    persistInstanceBan?: boolean;
}): Promise<number>;
export declare function bulkRemoveAccounts(opts: {
    user_ids: string[];
    action: BulkAccountAction;
    delete_messages: boolean;
    ban: boolean;
    reason?: string;
    actor_id: string;
    actor_is_operator: boolean;
    actor_rights?: bigint;
}): Promise<{
    processed: string[];
    skipped: {
        id: string;
        reason: "unknown" | "self" | "operator" | "failed";
    }[];
    messages_deleted: number;
    sessions_ended: number;
}>;
//# sourceMappingURL=accountRemoval.d.ts.map