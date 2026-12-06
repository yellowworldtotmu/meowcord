import { QueryRunner } from "typeorm";
import { Storage, StorageRead } from "./Storage";
export interface InventoryStorage extends Storage {
    inventory(): AsyncIterable<{
        path: string;
        size: number;
        generation?: string;
    }>;
    remoteGenerationConfirmation?: boolean;
}
export declare class QuotaStorage implements Storage {
    private backend;
    private initialized?;
    private namespace;
    private touched;
    private pendingTouches;
    private touchTimer?;
    private reading;
    constructor(backend: InventoryStorage, identity: string);
    private validate;
    private exclusive;
    initialize(): Promise<void>;
    private owner;
    private budgetPrincipal;
    private object;
    private reserve;
    private usage;
    private evict;
    private touch;
    flushTouches(runner?: QueryRunner): Promise<void>;
    private release;
    private confirm;
    set(path: string, data: Buffer, principal?: string): Promise<void>;
    clone(path: string, destination: string): Promise<void>;
    move(path: string, destination: string): Promise<void>;
    delete(path: string): Promise<void>;
    openRead(path: string, signal?: AbortSignal): Promise<StorageRead | null>;
    get(path: string): Promise<Buffer<ArrayBufferLike> | null>;
    exists(path: string): Promise<boolean>;
    isFile(path: string): Promise<boolean>;
}
//# sourceMappingURL=RuntimeQuotaStorage.d.ts.map