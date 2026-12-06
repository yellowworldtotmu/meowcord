import { ConnectedAccount } from "@spacebar/database";
import { Connection } from "@spacebar/util";
import { ConnectedAccountCommonOAuthTokenResponse, ConnectionCallbackSchema } from "@spacebar/schemas";
import { GenericOAuthSettings as GitHubSettings } from "../GenericOAuthSettings";
interface UserResponse {
    login: string;
    id: number;
    name: string;
}
export default class GitHubConnection extends Connection {
    readonly id = "github";
    friendlyName: string;
    setupUrl: string;
    requiredScopes: string[];
    readonly authorizeUrl = "https://github.com/login/oauth/authorize";
    readonly tokenUrl = "https://github.com/login/oauth/access_token";
    readonly userInfoUrl = "https://api.github.com/user";
    readonly scopes: string[];
    settings: GitHubSettings;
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