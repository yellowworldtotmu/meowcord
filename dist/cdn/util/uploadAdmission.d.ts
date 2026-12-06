import { Request, Response, RequestHandler } from "express";
import { HTTPError } from "lambert-server/HTTPError";
export declare const CLOUD_UPLOAD_OVERHEAD: number;
export declare const INTERNAL_UPLOAD_OVERHEAD: number;
export declare const INTERNAL_UPLOAD_FILE_LIMIT: number;
type UploadCapacity = {
    bytes: number;
    concurrent: number;
};
export declare class UploadAdmissionError extends HTTPError {
    readonly retryable: boolean;
    constructor(message: string, code: number, retryable?: boolean);
}
export declare const internalUploadBufferLimit: (req: Request) => number;
export declare const internalUploadBufferOverhead: (req: Request) => number;
export declare class UploadAdmission {
    private readonly capacity;
    private active;
    private reserved;
    constructor(capacity: () => UploadCapacity);
    reserve(fileBytes: number, overhead: number): () => void;
}
export declare const attachmentUploadAdmission: UploadAdmission;
export declare function bufferedUpload(limit: (req: Request, res: Response) => number, parser: RequestHandler, handler: (req: Request, res: Response) => Promise<unknown>, overhead?: number | ((req: Request, res: Response) => number), admission?: UploadAdmission): RequestHandler;
export {};
//# sourceMappingURL=uploadAdmission.d.ts.map