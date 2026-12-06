import { NextFunction, Request, Response } from "express";
export declare const CDN_CONTENT_SECURITY_POLICY = "sandbox; default-src 'none'; img-src 'self' data: blob:; media-src 'self' blob:; style-src 'unsafe-inline'; frame-ancestors 'none'";
export declare const safeMediaType: (mime: string | undefined | null) => string;
export declare const hasUnsafePathSegment: (path: string) => boolean;
export declare function cdnResponseSafety(req: Request, res: Response, next: NextFunction): Response<any, Record<string, any>> | undefined;
//# sourceMappingURL=responseSafety.d.ts.map