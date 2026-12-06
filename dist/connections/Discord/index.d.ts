import { ConnectedAccount } from "@spacebar/database";
import { Connection } from "@spacebar/util";
import { GenericOAuthSettings as DiscordSettings } from "../GenericOAuthSettings";
import { ConnectedAccountCommonOAuthTokenResponse, ConnectionCallbackSchema } from "@spacebar/schemas";
interface UserResponse {
    id: string;
    username: string;
    discriminator: string;
    avatar_url: string | null;
}
export default class DiscordConnection extends Connection {
    readonly id = "discord";
    readonly friendlyName = "Discord";
    readonly setupUrl = "https://discord.com/developers/applications";
    readonly requiredScopes: string[];
    readonly authorizeUrl = "https://discord.com/api/oauth2/authorize";
    readonly tokenUrl = "https://discord.com/api/oauth2/token";
    readonly userInfoUrl = "https://discord.com/api/users/@me";
    readonly scopes: string[];
    settings: DiscordSettings;
    init(): void;
    get isConfigured(): boolean;
    getAuthorizationUrl(userId: string): string;
    getTokenUrl(): string;
    exchangeCode(state: string, code: string): Promise<ConnectedAccountCommonOAuthTokenResponse>;
    getUser(token: string): Promise<UserResponse>;
    handleCallback(params: ConnectionCallbackSchema): Promise<ConnectedAccount | null>;
}
export {};
//# sourceMappingURL=index.d.ts.map