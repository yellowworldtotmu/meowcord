"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const tslib_1 = require("tslib");
const wretch_1 = tslib_1.__importDefault(require("wretch"));
const util_1 = require("@spacebar/util");
const GenericOAuthSettings_1 = require("../GenericOAuthSettings");
// interface XboxErrorResponse {
// 	error: string;
// 	error_description: string;
// }
class XboxConnection extends util_1.Connection {
    id = "xbox";
    friendlyName = "Xbox Live";
    setupUrl = "https://portal.azure.com/#blade/Microsoft_AAD_RegisteredApps/ApplicationsListBlade";
    requiredScopes = []; // these are part of the URL and don't need to be assigned
    authorizeUrl = "https://login.live.com/oauth20_authorize.srf";
    tokenUrl = "https://login.live.com/oauth20_token.srf";
    userInfoUrl = "https://xsts.auth.xboxlive.com/xsts/authorize";
    userAuthUrl = "https://user.auth.xboxlive.com/user/authenticate";
    scopes = ["Xboxlive.signin", "Xboxlive.offline_access"];
    settings = new GenericOAuthSettings_1.GenericOAuthSettings();
    init() {
        this.settings = util_1.ConnectionLoader.getConnectionConfig(this.id, this.settings);
        if (this.settings.enabled && (!this.settings.clientId || !this.settings.clientSecret))
            throw new Error(`Invalid settings for connection ${this.id}`);
    }
    get isConfigured() {
        return !!this.settings.clientId && !!this.settings.clientSecret;
    }
    getAuthorizationUrl(userId) {
        const state = this.createState(userId);
        const url = new URL(this.authorizeUrl);
        url.searchParams.append("client_id", this.settings.clientId);
        url.searchParams.append("redirect_uri", this.getRedirectUri());
        url.searchParams.append("response_type", "code");
        url.searchParams.append("scope", this.scopes.join(" "));
        url.searchParams.append("state", state);
        url.searchParams.append("approval_prompt", "auto");
        return url.toString();
    }
    getTokenUrl() {
        return this.tokenUrl;
    }
    async getUserToken(token) {
        return (0, wretch_1.default)(this.userAuthUrl)
            .headers({
            "x-xbl-contract-version": "3",
            "Content-Type": "application/json",
            Accept: "application/json",
        })
            .body(JSON.stringify({
            RelyingParty: "http://auth.xboxlive.com",
            TokenType: "JWT",
            Properties: {
                AuthMethod: "RPS",
                SiteName: "user.auth.xboxlive.com",
                RpsTicket: `d=${token}`,
            },
        }))
            .post()
            .json((res) => res.Token)
            .catch((e) => {
            console.error(e);
            throw util_1.DiscordApiErrors.GENERAL_ERROR;
        });
    }
    async exchangeCode(state, code) {
        this.validateState(state);
        const url = this.getTokenUrl();
        return (0, wretch_1.default)(url.toString())
            .headers({
            Accept: "application/json",
            "Content-Type": "application/x-www-form-urlencoded",
            Authorization: `Basic ${Buffer.from(`${this.settings.clientId}:${this.settings.clientSecret}`).toString("base64")}`,
        })
            .body(new URLSearchParams({
            grant_type: "authorization_code",
            code: code,
            client_id: this.settings.clientId,
            redirect_uri: this.getRedirectUri(),
            scope: this.scopes.join(" "),
        }))
            .post()
            .json()
            .catch((e) => {
            console.error(e);
            throw util_1.DiscordApiErrors.GENERAL_ERROR;
        });
    }
    async getUser(token) {
        const url = new URL(this.userInfoUrl);
        return (0, wretch_1.default)(url.toString())
            .headers({
            "x-xbl-contract-version": "3",
            "Content-Type": "application/json",
            Accept: "application/json",
        })
            .body(JSON.stringify({
            RelyingParty: "http://xboxlive.com",
            TokenType: "JWT",
            Properties: {
                UserTokens: [token],
                SandboxId: "RETAIL",
            },
        }))
            .post()
            .json()
            .catch((e) => {
            console.error(e);
            throw util_1.DiscordApiErrors.GENERAL_ERROR;
        });
    }
    async handleCallback(params) {
        const { state, code } = params;
        if (!code)
            throw new Error("No code provided");
        const userId = this.getUserId(state);
        const tokenData = await this.exchangeCode(state, code);
        const userToken = await this.getUserToken(tokenData.access_token);
        const userInfo = await this.getUser(userToken);
        const exists = await this.hasConnection(userId, userInfo.DisplayClaims.xui[0].xid);
        if (exists)
            return null;
        return await this.createConnection({
            token_data: { ...tokenData, fetched_at: Date.now() },
            user_id: userId,
            external_id: userInfo.DisplayClaims.xui[0].xid,
            friend_sync: params.friend_sync,
            name: userInfo.DisplayClaims.xui[0].gtg,
            type: this.id,
        });
    }
}
exports.default = XboxConnection;
//# sourceMappingURL=index.js.map