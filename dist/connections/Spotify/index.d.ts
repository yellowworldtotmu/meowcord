import { ConnectedAccount } from "@spacebar/database";
import { RefreshableConnection } from "@spacebar/util";
import { ConnectedAccountCommonOAuthTokenResponse, ConnectionCallbackSchema } from "@spacebar/schemas";
import { GenericOAuthSettings as SpotifySettings } from "../GenericOAuthSettings";
export interface UserResponse {
    display_name: string;
    id: string;
}
export interface TokenErrorResponse {
    error: string;
    error_description: string;
}
export interface ErrorResponse {
    error: {
        status: number;
        message: string;
    };
}
export default class SpotifyConnection extends RefreshableConnection {
    readonly id = "spotify";
    friendlyName: string;
    setupUrl: string;
    requiredScopes: string[];
    readonly authorizeUrl = "https://accounts.spotify.com/authorize";
    readonly tokenUrl = "https://accounts.spotify.com/api/token";
    readonly userInfoUrl = "https://api.spotify.com/v1/me";
    readonly scopes: string[];
    settings: SpotifySettings;
    init(): void;
    get isConfigured(): boolean;
    getAuthorizationUrl(userId: string): string;
    getTokenUrl(): string;
    exchangeCode(state: string, code: string): Promise<ConnectedAccountCommonOAuthTokenResponse>;
    refreshToken(connectedAccount: ConnectedAccount): Promise<ConnectedAccountCommonOAuthTokenResponse>;
    getUser(token: string): Promise<UserResponse>;
    handleCallback(params: ConnectionCallbackSchema): Promise<ConnectedAccount | null>;
}
//# sourceMappingURL=index.d.ts.map