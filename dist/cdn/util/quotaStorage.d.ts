import { StorageQuotaLedger, StorageQuotaRequest } from "./storageQuota";
export interface QuotaWriteResult {
    bytes: bigint;
    generation: string;
}
export interface QuotaStorageAdapter {
    write(request: StorageQuotaRequest, data: Buffer): Promise<QuotaWriteResult>;
    clone(request: StorageQuotaRequest, source: {
        path: string;
        generation: string;
    }): Promise<QuotaWriteResult>;
    unchanged(request: StorageQuotaRequest): Promise<boolean>;
    remove(path: string, generation: string): Promise<void>;
}
export declare class QuotaStorageCoordinator {
    private ledger;
    private adapter;
    constructor(ledger: StorageQuotaLedger, adapter: QuotaStorageAdapter);
    write(request: StorageQuotaRequest, data: Buffer): Promise<void>;
    clone(request: StorageQuotaRequest, source: {
        path: string;
        generation: string;
    }): Promise<void>;
    private perform;
    delete(namespace: string, path: string, generation: string): Promise<void>;
}
//# sourceMappingURL=quotaStorage.d.ts.map