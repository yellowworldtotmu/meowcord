import { ConnectedAccount } from "@spacebar/database";
import { Connection } from "@spacebar/util";
import { GenericOAuthSettings as EpicGamesSettings } from "../GenericOAuthSettings";
import { ConnectedAccountCommonOAuthTokenResponse, ConnectionCallbackSchema } from "@spacebar/schemas";
export interface UserResponse {
    accountId: string;
    displayName: string;
    preferredLanguage: string;
}
export interface EpicTokenResponse extends ConnectedAccountCommonOAuthTokenResponse {
    expires_at: string;
    refresh_expires_in: number;
    refresh_expires_at: string;
    account_id: string;
    client_id: string;
    application_id: string;
}
export default class EpicGamesConnection extends Connection {
    readonly id = "epicgames";
    readonly friendlyName = "Epic Games";
    readonly setupUrl = "https://dev.epicgames.com/portal";
    readonly requiredScopes: never[];
    readonly authorizeUrl = "https://www.epicgames.com/id/authorize";
    readonly tokenUrl = "https://api.epicgames.dev/epic/oauth/v1/token";
    readonly userInfoUrl = "https://api.epicgames.dev/epic/id/v1/accounts";
    readonly scopes: string[];
    settings: EpicGamesSettings;
    init(): void;
    get isConfigured(): boolean;
    getAuthorizationUrl(userId: string): string;
    getTokenUrl(): string;
    exchangeCode(state: string, code: string): Promise<EpicTokenResponse>;
    getUser(token: string): Promise<UserResponse[]>;
    handleCallback(params: ConnectionCallbackSchema): Promise<ConnectedAccount | null>;
}
//# sourceMappingURL=index.d.ts.map