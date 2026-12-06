"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const tslib_1 = require("tslib");
const wretch_1 = tslib_1.__importDefault(require("wretch"));
const util_1 = require("@spacebar/util");
const GenericOAuthSettings_1 = require("../GenericOAuthSettings");
// interface BattleNetErrorResponse {
// 	error: string;
// 	error_description: string;
// }
class BattleNetConnection extends util_1.Connection {
    id = "battlenet";
    friendlyName = "Battle.net";
    setupUrl = "(missing - contributions welcome)";
    requiredScopes = [];
    authorizeUrl = "https://oauth.battle.net/authorize";
    tokenUrl = "https://oauth.battle.net/token";
    userInfoUrl = "https://us.battle.net/oauth/userinfo";
    scopes = [];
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
        url.searchParams.append("scope", this.scopes.join(" "));
        url.searchParams.append("state", state);
        url.searchParams.append("response_type", "code");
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
        const exists = await this.hasConnection(userId, userInfo.id.toString());
        if (exists)
            return null;
        return await this.createConnection({
            user_id: userId,
            external_id: userInfo.id.toString(),
            friend_sync: params.friend_sync,
            name: userInfo.battletag,
            type: this.id,
        });
    }
}
exports.default = BattleNetConnection;
//# sourceMappingURL=index.js.map