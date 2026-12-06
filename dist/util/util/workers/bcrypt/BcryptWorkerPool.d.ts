import { Worker } from "node:worker_threads";
export declare class BcryptWorkerPool {
    private static _workers;
    private static _idx;
    static Init(count?: number): Promise<void>;
    static GetBcryptWorker(): BcryptWorker;
}
declare class BcryptWorker {
    worker: Worker;
    Init(): Promise<void>;
    terminate(): Promise<void>;
    hashPassword(password: string, rounds: number): Promise<string>;
}
export {};
//# sourceMappingURL=BcryptWorkerPool.d.ts.map