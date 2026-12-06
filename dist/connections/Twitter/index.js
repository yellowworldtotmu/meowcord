"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const tslib_1 = require("tslib");
const wretch_1 = tslib_1.__importDefault(require("wretch"));
const util_1 = require("@spacebar/util");
const GenericOAuthSettings_1 = require("../GenericOAuthSettings");
// interface TwitterErrorResponse {
// 	error: string;
// 	error_description: string;
// }
class TwitterConnection extends util_1.RefreshableConnection {
    id = "twitter";
    friendlyName = "Twitter";
    setupUrl = "https://console.x.com";
    requiredScopes = []; //no scopes nessecary
    authorizeUrl = "https://twitter.com/i/oauth2/authorize";
    tokenUrl = "https://api.twitter.com/2/oauth2/token";
    userInfoUrl = "https://api.twitter.com/2/users/me?user.fields=created_at%2Cdescription%2Cid%2Cname%2Cusername%2Cverified%2Clocation%2Curl";
    scopes = ["users.read", "tweet.read"];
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
        url.searchParams.append("code_challenge", "challenge"); // TODO: properly use PKCE challenge
        url.searchParams.append("code_challenge_method", "plain");
        return url.toString();
    }
    getTokenUrl() {
        return this.tokenUrl;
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
            code_verifier: "challenge", // TODO: properly use PKCE challenge
        }))
            .post()
            .json()
            .catch((e) => {
            console.error(e);
            throw util_1.DiscordApiErrors.GENERAL_ERROR;
        });
    }
    async refreshToken(connectedAccount) {
        if (!connectedAccount.token_data?.refresh_token)
            throw new Error("No refresh token available.");
        const refresh_token = connectedAccount.token_data.refresh_token;
        const url = this.getTokenUrl();
        return (0, wretch_1.default)(url.toString())
            .headers({
            Accept: "application/json",
            "Content-Type": "application/x-www-form-urlencoded",
            Authorization: `Basic ${Buffer.from(`${this.settings.clientId}:${this.settings.clientSecret}`).toString("base64")}`,
        })
            .body(new URLSearchParams({
            grant_type: "refresh_token",
            refresh_token,
            client_id: this.settings.clientId,
            redirect_uri: this.getRedirectUri(),
            code_verifier: "challenge", // TODO: properly use PKCE challenge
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
            Authorization: `Bearer ${token}`,
        })
            .get()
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
        const userInfo = await this.getUser(tokenData.access_token);
        const exists = await this.hasConnection(userId, userInfo.data.id);
        if (exists)
            return null;
        return await this.createConnection({
            token_data: { ...tokenData, fetched_at: Date.now() },
            user_id: userId,
            external_id: userInfo.data.id,
            friend_sync: params.friend_sync,
            name: userInfo.data.name,
            type: this.id,
        });
    }
}
exports.default = TwitterConnection;
//# sourceMappingURL=index.js.map