import { ConnectedAccount } from "@spacebar/database";
import { RefreshableConnection } from "@spacebar/util";
import { ConnectedAccountCommonOAuthTokenResponse, ConnectionCallbackSchema } from "@spacebar/schemas";
import { GenericOAuthSettings as TwitterSettings } from "../GenericOAuthSettings";
interface TwitterUserResponse {
    data: {
        id: string;
        name: string;
        username: string;
        created_at: string;
        location: string;
        url: string;
        description: string;
        verified: string;
    };
}
export default class TwitterConnection extends RefreshableConnection {
    readonly id = "twitter";
    friendlyName: string;
    setupUrl: string;
    requiredScopes: never[];
    readonly authorizeUrl = "https://twitter.com/i/oauth2/authorize";
    readonly tokenUrl = "https://api.twitter.com/2/oauth2/token";
    readonly userInfoUrl = "https://api.twitter.com/2/users/me?user.fields=created_at%2Cdescription%2Cid%2Cname%2Cusername%2Cverified%2Clocation%2Curl";
    readonly scopes: string[];
    settings: TwitterSettings;
    init(): void;
    get isConfigured(): boolean;
    getAuthorizationUrl(userId: string): string;
    getTokenUrl(): string;
    exchangeCode(state: string, code: string): Promise<ConnectedAccountCommonOAuthTokenResponse>;
    refreshToken(connectedAccount: ConnectedAccount): Promise<ConnectedAccountCommonOAuthTokenResponse>;
    getUser(token: string): Promise<TwitterUserResponse>;
    handleCallback(params: ConnectionCallbackSchema): Promise<ConnectedAccount | null>;
}
export {};
//# sourceMappingURL=index.d.ts.map