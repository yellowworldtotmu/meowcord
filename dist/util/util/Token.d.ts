import { KeyObject } from "node:crypto";
import { Session, User } from "@spacebar/database";
export declare const CurrentTokenFormatVersion: number;
export type UserTokenData = {
    user: User;
    session?: Session;
    tokenVersion: number;
    decoded: {
        id: string;
        iat: number;
        ver?: number;
        did?: string;
        scopes?: string[];
        exp?: number;
        nbf?: number;
    };
    oauth2?: {
        token_id: string;
        application_id: string;
        scopes: string[];
        expires_at: Date;
    };
};
export declare const checkToken: (token: string, opts?: {
    select?: string[];
    relations?: string[];
    ipAddress?: string;
    fingerprint?: string;
    federationRelay?: boolean;
    propagateBans?: boolean;
}) => Promise<UserTokenData>;
export declare const isSignInBlocked: (user: Pick<User, "disabled" | "account_standing" | "suspended_until" | "join_status">) => boolean;
export declare const hashOAuth2Token: (token: string) => string;
export declare const isOAuth2AccessToken: (authorization: string) => boolean;
export declare function checkOAuth2Token(authorization: string, opts?: {
    ipAddress?: string;
    fingerprint?: string;
    propagateBans?: boolean;
}): Promise<UserTokenData>;
export declare const federationRelaySecret: () => string;
export declare function generateFederationToken(id: string): string;
export declare function generateCompactToken(id: string): Promise<string>;
export declare function generateToken(id: string, isAdminSession?: boolean, scopes?: string[] | undefined, existingSession?: Session): Promise<string | undefined>;
export declare class JwtKeypairManager {
    #private;
    private static initialization;
    private static checking?;
    private static closing?;
    private static stopping;
    private static filesystemCheckInterval?;
    static get keypair(): JwtKeypair;
    static init(): Promise<void>;
    private static initialize;
    private static stopAdmission;
    private static close;
    private static runDeletionCheck;
    private static startCheck;
    private static writeKeypair;
    private static restoreMissingKeys;
}
declare class JwtKeypair {
    readonly privateKey: KeyObject;
    readonly publicKey: KeyObject;
    readonly fingerprint: string;
    constructor(privateKey: KeyObject, publicKey: KeyObject, fingerprint: string);
}
export {};
//# sourceMappingURL=Token.d.ts.map