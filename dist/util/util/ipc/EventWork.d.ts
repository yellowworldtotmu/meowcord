export declare class EventWork {
    private static readonly context;
    private static readonly scopes;
    private static registered;
    private static draining;
    private readonly pending;
    private closed;
    run(callback: () => unknown): void;
    close(): Promise<void>;
    private wait;
    private static drain;
}
//# sourceMappingURL=EventWork.d.ts.map