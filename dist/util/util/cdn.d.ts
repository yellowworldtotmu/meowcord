import { InternalCdnAttachment } from "@spacebar/util/dtos/MessageOptions";
export declare function uploadFile(path: string, file?: Pick<Express.Multer.File, "mimetype" | "originalname" | "buffer">, principal?: string, deadline?: AbortSignal): Promise<InternalCdnAttachment>;
type DeclaredAttachment = {
    id?: string | number;
    filename?: string;
    title?: string;
    description?: string;
    duration_secs?: number;
    waveform?: string;
    is_spoiler?: boolean;
};
export declare const uploadDeadline: () => AbortSignal;
export declare function uploadMessageFiles<T extends object>(path: string, files: Pick<Express.Multer.File, "fieldname" | "mimetype" | "originalname" | "buffer">[], declared?: T[], principal?: string): Promise<(T | (InternalCdnAttachment & Omit<DeclaredAttachment, "id" | "is_spoiler"> & {
    flags?: number;
}))[]>;
export declare function handleFile(path: string, body?: string, principal?: string): Promise<string | undefined>;
export declare function deleteFile(path: string): Promise<unknown>;
export {};
//# sourceMappingURL=cdn.d.ts.map