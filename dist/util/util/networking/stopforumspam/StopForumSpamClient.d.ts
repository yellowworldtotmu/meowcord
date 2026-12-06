export declare class StopForumSpamClient {
    private static stopForumSpamIpCache;
    private static stopForumSpamEmailCache;
    private static stopForumSpamUsernameCache;
    static checkAsync(email?: string, ipAddress?: string, username?: string): Promise<StopForumSpamResponse>;
}
export interface StopForumSpamResponse {
    success: 0 | 1;
    ip?: {
        value: string;
        appears: 0 | 1;
        lastseen: string;
        frequency: number;
        confidence?: number;
        delegated: string;
    };
    email?: {
        value: string;
        appears: 0 | 1;
        lastseen: string;
        frequency: number;
        confidence?: number;
    };
    username?: {
        value: string;
        appears: 0 | 1;
        lastseen: string;
        frequency: number;
        confidence?: number;
    };
}
//# sourceMappingURL=StopForumSpamClient.d.ts.map