import { ConnectedAccount } from "@spacebar/database";
import { Connection } from "@spacebar/util";
import { GenericOAuthSettings as XboxSettings } from "../GenericOAuthSettings";
import { ConnectedAccountCommonOAuthTokenResponse, ConnectionCallbackSchema } from "@spacebar/schemas";
interface XboxUserResponse {
    IssueInstant: string;
    NotAfter: string;
    Token: string;
    DisplayClaims: {
        xui: {
            gtg: string;
            xid: string;
            uhs: string;
            agg: string;
            usr: string;
            utr: string;
            prv: string;
        }[];
    };
}
export default class XboxConnection extends Connection {
    readonly id = "xbox";
    readonly friendlyName = "Xbox Live";
    readonly setupUrl = "https://portal.azure.com/#blade/Microsoft_AAD_RegisteredApps/ApplicationsListBlade";
    readonly requiredScopes: never[];
    readonly authorizeUrl = "https://login.live.com/oauth20_authorize.srf";
    readonly tokenUrl = "https://login.live.com/oauth20_token.srf";
    readonly userInfoUrl = "https://xsts.auth.xboxlive.com/xsts/authorize";
    readonly userAuthUrl = "https://user.auth.xboxlive.com/user/authenticate";
    readonly scopes: string[];
    settings: XboxSettings;
    init(): void;
    get isConfigured(): boolean;
    getAuthorizationUrl(userId: string): string;
    getTokenUrl(): string;
    getUserToken(token: string): Promise<string>;
    exchangeCode(state: string, code: string): Promise<ConnectedAccountCommonOAuthTokenResponse>;
    getUser(token: string): Promise<XboxUserResponse>;
    handleCallback(params: ConnectionCallbackSchema): Promise<ConnectedAccount | null>;
}
export {};
//# sourceMappingURL=index.d.ts.map