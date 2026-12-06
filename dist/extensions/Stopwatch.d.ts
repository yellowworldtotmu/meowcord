import { ElapsedTime } from "./ElapsedTime";
export declare class Stopwatch {
    private startTime;
    private endTime;
    static startNew(): Stopwatch;
    start(): void;
    reset(): void;
    stop(): void;
    elapsed(): ElapsedTime;
    getElapsedAndReset(): ElapsedTime;
}
export declare function timePromise<T>(fn: () => Promise<T>): Promise<{
    result: T;
    elapsed: ElapsedTime;
}>;
export declare function timeFunction<T>(fn: () => T): {
    result: T;
    elapsed: ElapsedTime;
};
//# sourceMappingURL=Stopwatch.d.ts.map