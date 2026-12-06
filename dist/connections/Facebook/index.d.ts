import { ConnectedAccount } from "@spacebar/database";
import { Connection } from "@spacebar/util";
import { GenericOAuthSettings as FacebookSettings } from "../GenericOAuthSettings";
import { ConnectedAccountCommonOAuthTokenResponse, ConnectionCallbackSchema } from "@spacebar/schemas";
export interface FacebookErrorResponse {
    error: {
        message: string;
        type: string;
        code: number;
        fbtrace_id: string;
    };
}
interface UserResponse {
    name: string;
    id: string;
}
export default class FacebookConnection extends Connection {
    readonly id = "facebook";
    readonly friendlyName = "Facebook";
    readonly setupUrl = "(missing - contributions welcome)";
    readonly requiredScopes: never[];
    readonly authorizeUrl = "https://www.facebook.com/v14.0/dialog/oauth";
    readonly tokenUrl = "https://graph.facebook.com/v14.0/oauth/access_token";
    readonly userInfoUrl = "https://graph.facebook.com/v14.0/me";
    readonly scopes: string[];
    settings: FacebookSettings;
    init(): void;
    get isConfigured(): boolean;
    getAuthorizationUrl(userId: string): string;
    getTokenUrl(code: string): string;
    exchangeCode(state: string, code: string): Promise<ConnectedAccountCommonOAuthTokenResponse>;
    getUser(token: string): Promise<UserResponse>;
    handleCallback(params: ConnectionCallbackSchema): Promise<ConnectedAccount | null>;
}
export {};
//# sourceMappingURL=index.d.ts.map