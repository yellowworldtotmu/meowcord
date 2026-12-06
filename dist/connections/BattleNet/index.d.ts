import { ConnectedAccount } from "@spacebar/database";
import { Connection } from "@spacebar/util";
import { GenericOAuthSettings as BattleNetSettings } from "../GenericOAuthSettings";
import { ConnectedAccountCommonOAuthTokenResponse, ConnectionCallbackSchema } from "@spacebar/schemas";
interface BattleNetConnectionUser {
    sub: string;
    id: number;
    battletag: string;
}
export default class BattleNetConnection extends Connection {
    readonly id = "battlenet";
    readonly friendlyName = "Battle.net";
    readonly setupUrl = "(missing - contributions welcome)";
    readonly requiredScopes: never[];
    readonly authorizeUrl = "https://oauth.battle.net/authorize";
    readonly tokenUrl = "https://oauth.battle.net/token";
    readonly userInfoUrl = "https://us.battle.net/oauth/userinfo";
    readonly scopes: never[];
    settings: BattleNetSettings;
    init(): void;
    get isConfigured(): boolean;
    getAuthorizationUrl(userId: string): string;
    getTokenUrl(): string;
    exchangeCode(state: string, code: string): Promise<ConnectedAccountCommonOAuthTokenResponse>;
    getUser(token: string): Promise<BattleNetConnectionUser>;
    handleCallback(params: ConnectionCallbackSchema): Promise<ConnectedAccount | null>;
}
export {};
//# sourceMappingURL=index.d.ts.map