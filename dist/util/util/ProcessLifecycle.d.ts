import EventEmitter from "node:events";
interface ProcessLifecycleEvents {
    starting: unknown[];
    running: unknown[];
    stopping: unknown[];
    draining: unknown[];
    stopped: unknown[];
    shutdownRequested: unknown[];
}
export declare class ProcessLifecycle {
    static state: keyof ProcessLifecycleEvents;
    static shutdownRequested: boolean;
    private static dispatchingShutdown;
    private static finalizeRequested;
    private static finalizing?;
    private static readonly finalizer;
    static eventEmitter: EventEmitter<ProcessLifecycleEvents>;
    static requestShutdown(): void;
    static Ready(): Promise<void>;
    static Shutdown(): Promise<void>;
    static Finalize(): Promise<void>;
    private static emitAsync;
}
export declare class SystemdLifecycle {
    private static writeData;
    static sendReady(): Promise<void>;
    static sendStopping(): Promise<void>;
    static setStatus(status: string): Promise<void>;
}
export {};
//# sourceMappingURL=ProcessLifecycle.d.ts.map