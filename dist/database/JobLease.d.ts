export declare const JOB_LEASE_MS = 60000;
export type JobLeaseResult<T> = {
    held: false;
} | {
    held: true;
    value: T;
};
export declare function claimJobLease(name: string, untilMs: number, holder?: string): Promise<string | null>;
export declare function withJobLease<T>(name: string, work: () => Promise<T>, holdForMs?: number): Promise<JobLeaseResult<T>>;
export declare function pauseJob(name: string, untilMs: number): Promise<void>;
export declare function resumeJob(name: string): Promise<void>;
//# sourceMappingURL=JobLease.d.ts.map