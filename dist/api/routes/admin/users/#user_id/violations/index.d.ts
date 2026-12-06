declare const router: import("express-serve-static-core").Router;
export declare function describeStanding(user_id: string): Promise<{
    standing: {
        state: import("@spacebar/schemas").AccountStandingState;
        override: number | null;
        automatic: import("@spacebar/schemas").AccountStandingState;
    };
    violations: {
        id: string;
        classification_type: number;
        description: string;
        actions: import("@spacebar/database").UserViolationAction[];
        created_at: Date;
        expires_at: Date;
        permanent: boolean;
        active: boolean;
        appeal_status: number | null;
        appealed_at: Date | null;
        appeal_signal: number | null;
        appeal_user_input: string | null;
        appeal_resolved_by: string | null;
        issued_by: {
            id: string;
            username: string;
            global_name: string | null;
        } | {
            username?: undefined;
            global_name?: undefined;
            id: string;
        } | null;
    }[];
}>;
export default router;
//# sourceMappingURL=index.d.ts.map