import { NextFunction, Request, Response, Router } from "express";
export declare const API_PREFIX_TRAILING_SLASH: RegExp;
type RouteLimit = {
    paths: string[];
    method?: "get" | "post" | "use";
    bucket?: string;
    count: number;
    window: number;
    onlyIp?: boolean;
};
export declare const pruneRateLimits: () => Promise<void>;
export declare function flushSharedRateLimits(): Promise<void>;
export declare function shareRateLimits(enabled: boolean): void;
export declare function addressBucket(address: string | undefined): string;
export declare function routeBucket(req: Request): string;
export default function rateLimit(opts: {
    bucket?: string;
    window: number;
    count: number;
    bot?: number;
    webhook?: number;
    oauth?: number;
    GET?: number;
    MODIFY?: number;
    error?: boolean;
    success?: boolean;
    onlyIp?: boolean;
    onlyUsers?: boolean;
    onlyAnonymous?: boolean;
    onlyWrites?: boolean;
    global?: boolean;
}): (req: Request, res: Response, next: NextFunction) => void | Response<any, Record<string, any>>;
export declare function initRateLimits(app: Router): Promise<void>;
export declare const anonymousRouteLimits: RouteLimit[];
export declare const topLevelRouteLimits: RouteLimit[];
export declare const topLevelRateLimitExemptions: string[];
export declare function initTopLevelRateLimits(app: Router): void;
export {};
//# sourceMappingURL=RateLimit.d.ts.map