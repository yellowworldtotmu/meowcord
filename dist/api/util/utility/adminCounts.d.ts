export declare const ADMIN_COUNTS_TTL_MS = 30000;
export declare function cachedAsync<T>(load: () => Promise<T>, ttl: number, now?: () => number): () => Promise<{
    value: T;
    sampled_at: string;
    expires: number;
}>;
export declare const adminCounts: () => Promise<{
    value: {
        users: number;
        remote_users: number;
        guilds: number;
        remote_guilds: number;
        messages: number;
        members: number;
        disabled_users: number;
        open_incidents: number;
        open_reports: number;
        online: number;
    };
    sampled_at: string;
    expires: number;
}>;
//# sourceMappingURL=adminCounts.d.ts.map