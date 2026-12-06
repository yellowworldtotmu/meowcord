import { Transform } from "node:stream";
import { QuotaStorageAdapter, QuotaWriteResult } from "./quotaStorage";
import { StorageQuotaRequest } from "./storageQuota";
export interface FileQuotaAdapterOptions {
    transform?: () => Transform;
    checkpoint?: (step: "prepared" | "written" | "renamed" | "recorded" | "before-delete" | "deleted") => Promise<void>;
}
export declare class FileQuotaStorageAdapter implements QuotaStorageAdapter {
    private namespace;
    private options;
    private root;
    constructor(root: string, namespace: string, options?: FileQuotaAdapterOptions);
    private initialize;
    private validate;
    private safePath;
    private target;
    private metadata;
    private fingerprint;
    private read;
    private syncDirectory;
    private record;
    private generation;
    private locked;
    private checkRequest;
    private verifyIntent;
    write(request: StorageQuotaRequest, data: Buffer): Promise<QuotaWriteResult>;
    clone(request: StorageQuotaRequest, source: {
        path: string;
        generation: string;
    }): Promise<QuotaWriteResult>;
    private perform;
    unchanged(request: StorageQuotaRequest): Promise<boolean>;
    remove(path: string, generation: string): Promise<void>;
}
//# sourceMappingURL=FileQuotaStorageAdapter.d.ts.map