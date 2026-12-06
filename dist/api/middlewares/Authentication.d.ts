import { NextFunction, Request, Response } from "express";
import { Session, User } from "@spacebar/database";
import { Rights, UserTokenData } from "@spacebar/util";
declare global {
    namespace Express {
        interface Request {
            user_id: string;
            user_bot: boolean;
            tokenData: UserTokenData;
            token: {
                id: string;
                iat: number;
                ver?: number;
                did?: string;
            };
            user: User;
            session?: Session;
            rights: Rights;
            fingerprint?: string;
            isAuthenticated: boolean;
            oauth2?: UserTokenData["oauth2"];
            federationRelay?: boolean;
        }
    }
}
export declare function Authentication(req: Request, res: Response, next: NextFunction): Promise<void>;
export declare function handleAuthentication(req: Request): Promise<void>;
//# sourceMappingURL=Authentication.d.ts.map