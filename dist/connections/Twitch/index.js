"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const tslib_1 = require("tslib");
const wretch_1 = tslib_1.__importDefault(require("wretch"));
const util_1 = require("@spacebar/util");
const GenericOAuthSettings_1 = require("../GenericOAuthSettings");
class TwitchConnection extends util_1.RefreshableConnection {
    id = "twitch";
    friendlyName = "Twitch.tv";
    setupUrl = "https://dev.twitch.tv/console/apps/create";
    requiredScopes;
    authorizeUrl = "https://id.twitch.tv/oauth2/authorize";
    tokenUrl = "https://id.twitch.tv/oauth2/token";
    userInfoUrl = "https://api.twitch.tv/helix/users";
    scopes = ["channel_subscriptions", "channel_check_subscription", "channel:read:subscriptions"];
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
    async refreshToken(connectedAccount) {
        if (!connectedAccount.token_data?.refresh_token)
            throw new Error("No refresh token available.");
        const refresh_token = connectedAccount.token_data.refresh_token;
        const url = this.getTokenUrl();
        return (0, wretch_1.default)(url.toString())
            .headers({
            Accept: "application/json",
            "Content-Type": "application/x-www-form-urlencoded",
        })
            .body(new URLSearchParams({
            grant_type: "refresh_token",
            client_id: this.settings.clientId,
            client_secret: this.settings.clientSecret,
            refresh_token: refresh_token,
        }))
            .post()
            .unauthorized(async () => {
            // assume the token was revoked
            await connectedAccount.revoke();
            // TODO: this used to be return, investigate how to properly handle this, or how this even behaves?
            throw util_1.DiscordApiErrors.CONNECTION_REVOKED;
        })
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
            "Client-Id": this.settings.clientId,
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
        const exists = await this.hasConnection(userId, userInfo.data[0].id);
        if (exists)
            return null;
        return await this.createConnection({
            token_data: { ...tokenData, fetched_at: Date.now() },
            user_id: userId,
            external_id: userInfo.data[0].id,
            friend_sync: params.friend_sync,
            name: userInfo.data[0].display_name,
            type: this.id,
        });
    }
}
exports.default = TwitchConnection;
//# sourceMappingURL=index.js.map