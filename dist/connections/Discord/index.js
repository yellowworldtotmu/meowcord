"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const tslib_1 = require("tslib");
const wretch_1 = tslib_1.__importDefault(require("wretch"));
const util_1 = require("@spacebar/util");
const GenericOAuthSettings_1 = require("../GenericOAuthSettings");
class DiscordConnection extends util_1.Connection {
    id = "discord";
    friendlyName = "Discord";
    setupUrl = "https://discord.com/developers/applications";
    requiredScopes = ["identify"];
    authorizeUrl = "https://discord.com/api/oauth2/authorize";
    tokenUrl = "https://discord.com/api/oauth2/token";
    userInfoUrl = "https://discord.com/api/users/@me";
    scopes = ["identify"];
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
        url.searchParams.append("state", state);
        url.searchParams.append("client_id", this.settings.clientId);
        url.searchParams.append("scope", this.scopes.join(" "));
        url.searchParams.append("response_type", "code");
        // controls whether, on repeated authorizations, the consent screen is shown
        url.searchParams.append("consent", "none");
        url.searchParams.append("redirect_uri", this.getRedirectUri());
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
        })
            .body(new URLSearchParams({
            client_id: this.settings.clientId,
            client_secret: this.settings.clientSecret,
            grant_type: "authorization_code",
            code: code,
            redirect_uri: this.getRedirectUri(),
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
        const exists = await this.hasConnection(userId, userInfo.id);
        if (exists)
            return null;
        return await this.createConnection({
            user_id: userId,
            external_id: userInfo.id,
            friend_sync: params.friend_sync,
            name: `${userInfo.username}#${userInfo.discriminator}`,
            type: this.id,
        });
    }
}
exports.default = DiscordConnection;
//# sourceMappingURL=index.js.map