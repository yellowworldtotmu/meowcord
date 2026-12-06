import { NextFunction, Request, Response } from "express";
export declare const EMBEDDABLE_CONTENT_SECURITY_POLICY = "default-src *  data: blob: filesystem: about: ws: wss: 'unsafe-inline' 'unsafe-eval'; script-src * data: blob: 'unsafe-inline' 'unsafe-eval'; connect-src * data: blob: 'unsafe-inline'; img-src * data: blob: 'unsafe-inline'; frame-src * data: blob: ; style-src * data: blob: 'unsafe-inline'; font-src * data: blob: 'unsafe-inline';";
export declare function isInstanceOrigin(req: Request, origin: string | undefined): boolean;
export declare function CORS(req: Request, res: Response, next: NextFunction): void;
//# sourceMappingURL=CORS.d.ts.map