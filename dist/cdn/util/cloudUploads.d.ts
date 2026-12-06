import { NextFunction, Request, Response } from "express";
import { CloudAttachment } from "@spacebar/database";
export declare function requireInternalUploadSignature(req: Request, _res: Response, next: NextFunction): void;
export declare function declaredCloudUploadLimit(attachment: CloudAttachment): number;
export declare function requireCloudUploadReservation(req: Request, res: Response, next: NextFunction): Promise<void>;
//# sourceMappingURL=cloudUploads.d.ts.map