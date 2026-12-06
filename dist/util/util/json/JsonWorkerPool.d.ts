export declare class JsonWorkerPool {
    private static readonly maxPendingRequests;
    private static readonly maxPendingInputBytes;
    private readonly workers;
    private readonly terminating;
    private readonly work;
    private nextId;
    private pendingRequests;
    private pendingInputBytes;
    private registered;
    private terminationFailed;
    private closing?;
    request(type: "serialize", value: unknown): Promise<string | undefined>;
    request(type: "deserialize", value: string): Promise<unknown>;
    private limit;
    private select;
    private dispatch;
    private settle;
    private fail;
    private terminate;
    close(): Promise<void>;
}
//# sourceMappingURL=JsonWorkerPool.d.ts.map