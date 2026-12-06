import { ConnectedAccount } from "@spacebar/database";
import { Connection } from "@spacebar/util";
import { GenericOAuthSettings as RedditSettings } from "../GenericOAuthSettings";
import { ConnectedAccountCommonOAuthTokenResponse, ConnectionCallbackSchema } from "@spacebar/schemas";
export interface UserResponse {
    verified: boolean;
    coins: number;
    id: string;
    is_mod: boolean;
    has_verified_email: boolean;
    total_karma: number;
    name: string;
    created: number;
    gold_creddits: number;
    created_utc: number;
}
export interface ErrorResponse {
    message: string;
    error: number;
}
export default class RedditConnection extends Connection {
    readonly id = "reddit";
    friendlyName: string;
    setupUrl: string;
    requiredScopes: never[];
    readonly authorizeUrl = "https://www.reddit.com/api/v1/authorize";
    readonly tokenUrl = "https://www.reddit.com/api/v1/access_token";
    readonly userInfoUrl = "https://oauth.reddit.com/api/v1/me";
    readonly scopes: string[];
    settings: RedditSettings;
    init(): void;
    get isConfigured(): boolean;
    getAuthorizationUrl(userId: string): string;
    getTokenUrl(): string;
    exchangeCode(state: string, code: string): Promise<ConnectedAccountCommonOAuthTokenResponse>;
    getUser(token: string): Promise<UserResponse>;
    handleCallback(params: ConnectionCallbackSchema): Promise<ConnectedAccount | null>;
}
//# sourceMappingURL=index.d.ts.map