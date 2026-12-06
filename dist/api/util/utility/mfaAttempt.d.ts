export type MfaAttemptStore = {
    query: (sql: string, parameters?: unknown[]) => Promise<unknown[]>;
};
export declare function reserveMfaAttempt(store: MfaAttemptStore, ticket: string, expires: number): Promise<string | null>;
export declare function consumeMfaTicket(store: MfaAttemptStore, hash: string): Promise<boolean>;
//# sourceMappingURL=mfaAttempt.d.ts.map