import { ConnectedAccount } from "@spacebar/database";
import { RefreshableConnection } from "@spacebar/util";
import { GenericOAuthSettings as TwitchSettings } from "../GenericOAuthSettings";
import { ConnectedAccountCommonOAuthTokenResponse, ConnectionCallbackSchema } from "@spacebar/schemas";
interface TwitchConnectionUserResponse {
    data: {
        id: string;
        login: string;
        display_name: string;
        type: string;
        broadcaster_type: string;
        description: string;
        profile_image_url: string;
        offline_image_url: string;
        view_count: number;
        created_at: string;
    }[];
}
export default class TwitchConnection extends RefreshableConnection {
    readonly id = "twitch";
    friendlyName: string;
    setupUrl: string;
    requiredScopes: string[];
    readonly authorizeUrl = "https://id.twitch.tv/oauth2/authorize";
    readonly tokenUrl = "https://id.twitch.tv/oauth2/token";
    readonly userInfoUrl = "https://api.twitch.tv/helix/users";
    readonly scopes: string[];
    settings: TwitchSettings;
    init(): void;
    get isConfigured(): boolean;
    getAuthorizationUrl(userId: string): string;
    getTokenUrl(): string;
    exchangeCode(state: string, code: string): Promise<ConnectedAccountCommonOAuthTokenResponse>;
    refreshToken(connectedAccount: ConnectedAccount): Promise<ConnectedAccountCommonOAuthTokenResponse>;
    getUser(token: string): Promise<TwitchConnectionUserResponse>;
    handleCallback(params: ConnectionCallbackSchema): Promise<ConnectedAccount | null>;
}
export {};
//# sourceMappingURL=index.d.ts.map