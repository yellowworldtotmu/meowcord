import { Request, Response } from "express";
export declare const requestSearch: (req: Request) => string;
export declare const sendFederationError: (res: Response, error: unknown) => Response<any, Record<string, any>>;
export declare const sendRemoteMedia: (req: Request, res: Response, instance: string, pathname: string, search: string) => Promise<Response<any, Record<string, any>>>;
export declare const sendRemoteFallback: (req: Request, res: Response, localId: string, remotePath: (remoteId: string) => string) => Promise<boolean>;
export declare const extension: (name: string) => string;
export declare const sendRemoteMemberMedia: (req: Request, res: Response, guildId: string, userId: string, kind: "avatars" | "banners", hash: string) => Promise<boolean>;
//# sourceMappingURL=federationMedia.d.ts.map