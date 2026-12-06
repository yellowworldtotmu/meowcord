import { Request } from "express";
import { Application, User } from "@spacebar/database";
import { ResponseError } from "./mfa";
export declare const OAUTH2_TOKEN_TTL = 604800;
export declare const OAUTH2_CODE_TTL = 600;
export declare const PUBLIC_OAUTH2_CLIENT: number;
export declare const CLIENT_CREDENTIALS_SCOPES: string[];
export declare const OAUTH2_SCOPES: string[];
export declare const OAuth2Error: (error: string, error_description: string, status?: number) => ResponseError;
export declare const invalidScopeError: () => ResponseError;
export declare function parseOAuth2Scopes(scope: unknown, fallback?: string[]): string[];
export declare const randomOAuth2Token: () => string;
export declare const signRefreshToken: (family: string) => string;
export declare const refreshTokenFamily: (token: string) => string | null;
export declare const hashClientSecret: (secret: string) => string;
export declare const pkceChallenge: (verifier: string) => string;
export declare function clientCredentialsOf(req: Request): {
    client_id: string | undefined;
    client_secret: string | undefined;
};
export declare function authenticateClient(req: Request, secretOptional: (app: Application) => boolean): Promise<Application>;
export declare const isPublicClient: (app: Application) => boolean;
export declare function issueOAuth2Token(opts: {
    user_id: string;
    application_id: string;
    authorization_id?: string;
    scopes: string[];
    refresh: boolean;
    code_hash?: string;
}): Promise<{
    token_type: string;
    access_token: string;
    expires_in: number;
    refresh_token?: string | undefined;
    scope: string;
}>;
export declare const oauth2TokenResponse: (access_token: string, scopes: string[], refresh_token?: string) => {
    token_type: string;
    access_token: string;
    expires_in: number;
    refresh_token?: string | undefined;
    scope: string;
};
export declare function revokeOAuth2Grant(user_id: string, application_id: string): Promise<void>;
export declare const oauth2User: (user: User, scopes: string[]) => {
    id: import("../../../schemas").Snowflake;
    username: string;
    discriminator: string;
    global_name?: string | null;
    avatar: string | null;
    avatar_decoration_data?: import("../../../schemas").AvatarDecorationData | null;
    collectibles?: import("../../../schemas").Collectibles | null;
    display_name_styles?: import("../../../schemas").DisplayNameStyle | null;
    primary_guild?: import("../../../schemas").PrimaryGuild | null;
    bot?: boolean;
    system?: boolean;
    banner?: string | null;
    accent_color?: number | null;
    public_flags?: number;
    avatar_corner_radius?: number | null;
    flags: number;
    premium_type: number;
    mfa_enabled: boolean;
    locale: string;
    email?: string | null | undefined;
    verified?: boolean | undefined;
};
//# sourceMappingURL=oauth2.d.ts.map