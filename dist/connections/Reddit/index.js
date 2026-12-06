"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const tslib_1 = require("tslib");
const wretch_1 = tslib_1.__importDefault(require("wretch"));
const util_1 = require("@spacebar/util");
const GenericOAuthSettings_1 = require("../GenericOAuthSettings");
class RedditConnection extends util_1.Connection {
    id = "reddit";
    friendlyName = "Reddit";
    setupUrl = "https://www.reddit.com/prefs/apps";
    requiredScopes = []; // Does not seem to offer platform-side scope controls
    authorizeUrl = "https://www.reddit.com/api/v1/authorize";
    tokenUrl = "https://www.reddit.com/api/v1/access_token";
    userInfoUrl = "https://oauth.reddit.com/api/v1/me";
    scopes = ["identity"];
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
        const exists = await this.hasConnection(userId, userInfo.id.toString());
        if (exists)
            return null;
        // TODO: connection metadata
        return await this.createConnection({
            user_id: userId,
            external_id: userInfo.id.toString(),
            friend_sync: params.friend_sync,
            name: userInfo.name,
            verified: userInfo.has_verified_email,
            type: this.id,
        });
    }
}
exports.default = RedditConnection;
//# sourceMappingURL=index.js.map