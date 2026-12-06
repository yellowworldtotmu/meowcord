import { NextFunction, Request, Response } from "express";
export declare function redactBody(body: unknown, depth?: number): unknown;
export declare function ErrorHandler(error: Error & {
    type?: string;
}, req: Request, res: Response, next: NextFunction): void | Response<any, Record<string, any>>;
//# sourceMappingURL=ErrorHandler.d.ts.map