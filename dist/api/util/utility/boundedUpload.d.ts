import { NextFunction, Request, Response } from "express";
import multer from "multer";
export declare const MAX_UPLOAD_REQUEST_BYTES: number;
export declare function boundedMemoryStorage(totalBytes?: number): multer.StorageEngine;
export declare function boundedMessageUpload(storage?: multer.StorageEngine): (req: Request, res: Response, next: NextFunction) => unknown;
//# sourceMappingURL=boundedUpload.d.ts.map