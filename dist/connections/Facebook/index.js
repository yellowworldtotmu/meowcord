"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const tslib_1 = require("tslib");
const wretch_1 = tslib_1.__importDefault(require("wretch"));
const util_1 = require("@spacebar/util");
const GenericOAuthSettings_1 = require("../GenericOAuthSettings");
class FacebookConnection extends util_1.Connection {
    id = "facebook";
    friendlyName = "Facebook";
    setupUrl = "(missing - contributions welcome)";
    requiredScopes = [];
    authorizeUrl = "https://www.facebook.com/v14.0/dialog/oauth";
    tokenUrl = "https://graph.facebook.com/v14.0/oauth/access_token";
    userInfoUrl = "https://graph.facebook.com/v14.0/me";
    scopes = ["public_profile"];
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
        url.searchParams.append("state", state);
        url.searchParams.append("response_type", "code");
        url.searchParams.append("scope", this.scopes.join(" "));
        url.searchParams.append("display", "popup");
        return url.toString();
    }
    getTokenUrl(code) {
        const url = new URL(this.tokenUrl);
        url.searchParams.append("client_id", this.settings.clientId);
        url.searchParams.append("client_secret", this.settings.clientSecret);
        url.searchParams.append("code", code);
        url.searchParams.append("redirect_uri", this.getRedirectUri());
        return url.toString();
    }
    async exchangeCode(state, code) {
        this.validateState(state);
        const url = this.getTokenUrl(code);
        return (0, wretch_1.default)(url.toString())
            .headers({
            Accept: "application/json",
        })
            .get()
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
        const exists = await this.hasConnection(userId, userInfo.id);
        if (exists)
            return null;
        return await this.createConnection({
            user_id: userId,
            external_id: userInfo.id,
            friend_sync: params.friend_sync,
            name: userInfo.name,
            type: this.id,
        });
    }
}
exports.default = FacebookConnection;
//# sourceMappingURL=index.js.map