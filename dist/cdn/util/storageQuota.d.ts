interface LedgerRow {
    namespace: string;
    key: string;
    id: string;
    path: string;
    principal: string;
    category: StorageQuotaRequest["category"];
    state: string;
    generation: string;
    pending_operation: string | null;
    bytes: string;
    used_bytes: string;
    reserved_bytes: string;
    used_objects: string;
    reserved_objects: string;
    upper_bytes: string;
    prior_bytes: string;
    prior_exists: boolean;
    prior_generation: string;
    actual_bytes: string | null;
}
export interface QuotaTransaction {
    query(sql: string, parameters?: unknown[]): Promise<LedgerRow[]>;
}
export interface QuotaDatabase {
    transaction<T>(callback: (transaction: QuotaTransaction) => Promise<T>): Promise<T>;
}
export interface StorageQuotaLimits {
    instanceBytes: number;
    principalBytes: number;
    cacheBytes: number;
    instanceObjects: number;
    principalObjects: number;
    cacheObjects: number;
}
export interface StorageQuotaRequest {
    namespace: string;
    id: string;
    path: string;
    principal: string;
    category: "upload" | "managed" | "export" | "cache" | "legacy-unattributed";
    upperBytes: bigint;
}
type Operation = StorageQuotaRequest & {
    priorBytes: bigint;
    priorExists: boolean;
    priorGeneration: string;
    state: string;
    actualBytes?: bigint;
};
export declare class StorageQuotaLedger {
    private database;
    private limits;
    constructor(database: QuotaDatabase, limits: StorageQuotaLimits);
    private keys;
    private accounts;
    private counters;
    reserve(request: StorageQuotaRequest): Promise<{
        operation: Operation;
        created: boolean;
    }>;
    private transition;
    finalize(namespace: string, id: string, actualBytes: bigint): Promise<void>;
    cancelUnchanged(namespace: string, id: string): Promise<void>;
    deleteConfirmed(namespace: string, path: string, generation: string, remove: () => Promise<void>): Promise<void>;
}
export {};
//# sourceMappingURL=storageQuota.d.ts.map