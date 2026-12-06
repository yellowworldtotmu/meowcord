"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const tslib_1 = require("tslib");
const wretch_1 = tslib_1.__importDefault(require("wretch"));
const util_1 = require("@spacebar/util");
const GenericOAuthSettings_1 = require("../GenericOAuthSettings");
class EpicGamesConnection extends util_1.Connection {
    id = "epicgames";
    friendlyName = "Epic Games";
    setupUrl = "https://dev.epicgames.com/portal";
    requiredScopes = [];
    authorizeUrl = "https://www.epicgames.com/id/authorize";
    tokenUrl = "https://api.epicgames.dev/epic/oauth/v1/token";
    userInfoUrl = "https://api.epicgames.dev/epic/id/v1/accounts";
    scopes = ["basic profile"];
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
            Authorization: `Basic ${Buffer.from(`${this.settings.clientId}:${this.settings.clientSecret}`).toString("base64")}`,
            "Content-Type": "application/x-www-form-urlencoded",
        })
            .body(new URLSearchParams({
            grant_type: "authorization_code",
            code,
        }))
            .post()
            .json()
            .catch((e) => {
            console.error(e);
            throw util_1.DiscordApiErrors.GENERAL_ERROR;
        });
    }
    async getUser(token) {
        const { sub } = JSON.parse(Buffer.from(token.split(".")[1], "base64").toString("utf8"));
        const url = new URL(this.userInfoUrl);
        url.searchParams.append("accountId", sub);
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
        const exists = await this.hasConnection(userId, userInfo[0].accountId);
        if (exists)
            return null;
        return await this.createConnection({
            user_id: userId,
            external_id: userInfo[0].accountId,
            friend_sync: params.friend_sync,
            name: userInfo[0].displayName,
            type: this.id,
        });
    }
}
exports.default = EpicGamesConnection;
//# sourceMappingURL=index.js.map