import type { Storage, StorageRead } from "./Storage";
export declare class S3Storage implements Storage {
    private region;
    private bucket;
    private endpoint;
    private forcePathStyle;
    private basePath?;
    readonly remoteGenerationConfirmation = true;
    private client;
    constructor(region: string, bucket: string, endpoint: string, forcePathStyle: boolean, basePath?: string | undefined);
    isFile(path: string): Promise<boolean>;
    /**
     * Always return a string, to ensure consistency.
     */
    get bucketBasePath(): string;
    inventory(): AsyncIterable<{
        path: string;
        size: number;
        generation?: string;
    }>;
    set(path: string, data: Buffer, _principal?: string, generation?: string): Promise<void>;
    clone(path: string, newPath: string, generation?: string): Promise<void>;
    openRead(path: string, signal?: AbortSignal): Promise<StorageRead | null>;
    get(path: string): Promise<Buffer | null>;
    delete(path: string): Promise<void>;
    exists(path: string): Promise<boolean>;
    move(path: string, newPath: string): Promise<void>;
}
//# sourceMappingURL=S3Storage.d.ts.map