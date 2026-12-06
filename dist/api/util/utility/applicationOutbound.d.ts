import { Request, Response } from "express";
export declare function withApplicationOutbound<T>(applicationId: string, operation: () => Promise<T>): Promise<T>;
export declare function proxyApplicationRequest(applicationId: string, url: string, req: Request, res: Response): Promise<void>;
//# sourceMappingURL=applicationOutbound.d.ts.map