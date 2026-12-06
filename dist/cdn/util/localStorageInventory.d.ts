export interface InventoryConnection {
    connect(): Promise<unknown>;
    release(): Promise<unknown>;
    query(sql: string, parameters?: unknown[]): Promise<unknown>;
    startTransaction?(): Promise<void>;
    commitTransaction?(): Promise<void>;
    rollbackTransaction?(): Promise<void>;
}
export interface InventoryDatabase {
    createQueryRunner(): InventoryConnection;
}
export interface InventoryBarrier {
    token: string;
    assertQuiescent(): Promise<void>;
}
export interface InventoryPolicy {
    batchSize: number;
    maxEntries: number;
    maxMetadataFiles: number;
    maxMetadataBytes: number;
}
export interface InventoryStatus {
    state: string;
    phase: string;
    epoch: string;
    objects: string;
    bytes: string;
    metadataObjects: string;
    metadataBytes: string;
}
export declare class LocalStorageInventory {
    private database;
    private namespace;
    private barrier;
    private policy;
    private scan;
    private root;
    constructor(database: InventoryDatabase, root: string, namespace: string, barrier: InventoryBarrier, policy: InventoryPolicy);
    private query;
    private validateRoot;
    private locator;
    private directoryIdentity;
    private read;
    private fingerprint;
    private record;
    private closeScan;
    close(): Promise<void>;
    private exclusive;
    private assertNoOperations;
    private transaction;
    private run;
    start(): Promise<InventoryStatus>;
    private references;
    private status;
    private importFile;
    private advancePhase;
    step(): Promise<InventoryStatus>;
    provision(principal: string): Promise<void>;
}
//# sourceMappingURL=localStorageInventory.d.ts.map