export interface InventoryOwner {
    principal: string;
    category: "upload" | "managed" | "cache" | "legacy-unattributed";
}
export interface InventoryReferenceQuery {
    query(sql: string, parameters?: unknown[]): Promise<{
        principal: string | null;
    }[]>;
}
export declare class StorageInventoryReferences {
    private database;
    constructor(database: InventoryReferenceQuery);
    resolve(path: string): Promise<InventoryOwner>;
    persistedPrincipal(principal: string): Promise<boolean>;
}
//# sourceMappingURL=storageInventoryReferences.d.ts.map