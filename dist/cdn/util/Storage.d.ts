import { Readable } from "node:stream";
export interface StorageRead {
    size: number;
    generation?: string;
    stream: Readable;
}
export interface Storage {
    openRead?(path: string, signal?: AbortSignal): Promise<StorageRead | null>;
    set(path: string, data: Buffer, principal?: string, generation?: string): Promise<void>;
    clone(path: string, newPath: string, generation?: string): Promise<void>;
    get(path: string): Promise<Buffer | null>;
    delete(path: string): Promise<void>;
    exists(path: string): Promise<boolean>;
    isFile(path: string): Promise<boolean>;
    move(path: string, newPath: string): Promise<void>;
}
declare let storage: Storage;
export declare const useStorage: (backend: Storage) => void;
export { storage };
//# sourceMappingURL=Storage.d.ts.map