import type { Storage, StorageRead } from "./Storage";
export declare class FileStorage implements Storage {
    getFsPath(path: string): string;
    private safePath;
    inventory(): AsyncIterable<{
        path: string;
        size: number;
    }>;
    isFile(path: string): Promise<boolean>;
    openRead(path: string, signal?: AbortSignal): Promise<StorageRead | null>;
    get(path: string): Promise<Buffer | null>;
    clone(path: string, newPath: string): Promise<void>;
    set(path: string, value: Buffer): Promise<void>;
    delete(path: string): Promise<void>;
    exists(path: string): Promise<boolean>;
    move(path: string, newPath: string): Promise<void>;
}
//# sourceMappingURL=FileStorage.d.ts.map