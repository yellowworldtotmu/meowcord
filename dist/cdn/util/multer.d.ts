import multerConfig from "multer";
import { Request, Response, RequestHandler } from "express";
export declare const multer: multerConfig.Multer;
export declare function internalUpload(handler: (req: Request, res: Response) => Promise<unknown>): RequestHandler;
//# sourceMappingURL=multer.d.ts.map