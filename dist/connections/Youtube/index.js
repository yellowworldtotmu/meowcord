"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const tslib_1 = require("tslib");
const wretch_1 = tslib_1.__importDefault(require("wretch"));
const util_1 = require("@spacebar/util");
const GenericOAuthSettings_1 = require("../GenericOAuthSettings");
class YoutubeConnection extends util_1.Connection {
    id = "youtube";
    friendlyName = "YouTube";
    setupUrl = "https://console.cloud.google.com/apis/api/youtube.googleapis.com";
    requiredScopes = ["/auth/youtube.readonly"];
    authorizeUrl = "https://accounts.google.com/o/oauth2/v2/auth";
    tokenUrl = "https://oauth2.googleapis.com/token";
    userInfoUrl = "https://www.googleapis.com/youtube/v3/channels?mine=true&part=snippet";
    scopes = ["https://www.googleapis.com/auth/youtube.readonly"];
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
            "Content-Type": "application/x-www-form-urlencoded",
        })
            .body(new URLSearchParams({
            grant_type: "authorization_code",
            code: code,
            client_id: this.settings.clientId,
            client_secret: this.settings.clientSecret,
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
        const exists = await this.hasConnection(userId, userInfo.items[0].id);
        if (exists)
            return null;
        return await this.createConnection({
            token_data: { ...tokenData, fetched_at: Date.now() },
            user_id: userId,
            external_id: userInfo.items[0].id,
            friend_sync: params.friend_sync,
            name: userInfo.items[0].snippet.title,
            type: this.id,
        });
    }
}
exports.default = YoutubeConnection;
//# sourceMappingURL=index.js.map