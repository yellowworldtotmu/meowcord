import { Response } from "express";
export declare function sendAsset(res: Response, data: Buffer, name: string): Promise<Response<any, Record<string, any>>>;
export declare function fetchUpstreamAsset(path: string, url: string): Promise<Buffer | null>;
//# sourceMappingURL=upstream.d.ts.map