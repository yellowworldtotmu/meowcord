declare const router: import("express-serve-static-core").Router;
export declare const instanceFilter: (raw: unknown) => string | null;
export declare function markJoined<T extends {
    guilds?: {
        id: string;
        instance: string;
    }[];
}>(directory: T, user_id: string | undefined): Promise<T>;
export default router;
//# sourceMappingURL=discovery.d.ts.map