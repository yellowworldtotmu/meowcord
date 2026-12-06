import type { Request, Response } from "express";
export type MobileEndpoints = {
    api: string;
    gateway: string;
    cdn: string;
    media: string;
};
export declare const mobileEndpoints: (requestOrigin: string, instance?: unknown) => MobileEndpoints;
export declare const sendMobileBundle: (req: Request, res: Response) => Response<any, Record<string, any>> | undefined;
//# sourceMappingURL=MobileBundle.d.ts.map