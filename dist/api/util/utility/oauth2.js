"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.oauth2User = exports.oauth2TokenResponse = exports.isPublicClient = exports.pkceChallenge = exports.hashClientSecret = exports.refreshTokenFamily = exports.signRefreshToken = exports.randomOAuth2Token = exports.invalidScopeError = exports.OAuth2Error = exports.OAUTH2_SCOPES = exports.CLIENT_CREDENTIALS_SCOPES = exports.PUBLIC_OAUTH2_CLIENT = exports.OAUTH2_CODE_TTL = exports.OAUTH2_TOKEN_TTL = void 0;
exports.parseOAuth2Scopes = parseOAuth2Scopes;
exports.clientCredentialsOf = clientCredentialsOf;
exports.authenticateClient = authenticateClient;
exports.issueOAuth2Token = issueOAuth2Token;
exports.revokeOAuth2Grant = revokeOAuth2Grant;
const tslib_1 = require("tslib");
const node_crypto_1 = tslib_1.__importDefault(require("node:crypto"));
const typeorm_1 = require("typeorm");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const mfa_1 = require("./mfa");
exports.OAUTH2_TOKEN_TTL = 604800;
exports.OAUTH2_CODE_TTL = 600;
exports.PUBLIC_OAUTH2_CLIENT = 1 << 8;
exports.CLIENT_CREDENTIALS_SCOPES = [
    "identify",
    "email",
    "connections",
    "guilds",
    "guilds.members.read",
    "applications.commands.update",
    "applications.commands.permissions.update",
    "applications.entitlements",
    "role_connections.write",
];
exports.OAUTH2_SCOPES = [
    "activities.read",
    "activities.write",
    "applications.builds.read",
    "applications.builds.upload",
    "applications.commands",
    "applications.commands.update",
    "applications.commands.permissions.update",
    "applications.entitlements",
    "applications.store.update",
    "bot",
    "connections",
    "dm_channels.read",
    "email",
    "gdm.join",
    "guilds",
    "guilds.join",
    "guilds.members.read",
    "identify",
    "identify.premium",
    "messages.read",
    "openid",
    "relationships.read",
    "role_connections.write",
    "rpc",
    "rpc.activities.write",
    "rpc.notifications.read",
    "rpc.voice.read",
    "rpc.voice.write",
    "voice",
    "webhook.incoming",
];
const OAuth2Error = (error, error_description, status = 400) => new mfa_1.ResponseError(status, { error, error_description });
exports.OAuth2Error = OAuth2Error;
const invalidScopeError = () => (0, exports.OAuth2Error)("invalid_scope", "The requested scope is invalid, unknown, or malformed.");
exports.invalidScopeError = invalidScopeError;
function parseOAuth2Scopes(scope, fallback = []) {
    const scopes = String(scope ?? "")
        .split(/[\s+]+/)
        .filter(Boolean);
    if (scopes.some((name) => !exports.OAUTH2_SCOPES.includes(name)))
        throw (0, exports.invalidScopeError)();
    return [...new Set(scopes.length ? scopes : fallback)];
}
const randomOAuth2Token = () => node_crypto_1.default.randomBytes(24).toString("base64url");
exports.randomOAuth2Token = randomOAuth2Token;
const refreshTokenMac = (family, nonce) => node_crypto_1.default
    .createHmac("sha256", util_1.JwtKeypairManager.keypair.privateKey.export({ format: "pem", type: "sec1" }))
    .update(`oauth2-refresh\n${family}\n${nonce}`)
    .digest("base64url");
const signRefreshToken = (family) => {
    const nonce = (0, exports.randomOAuth2Token)();
    return `${family}.${nonce}.${refreshTokenMac(family, nonce)}`;
};
exports.signRefreshToken = signRefreshToken;
const refreshTokenFamily = (token) => {
    const [family, nonce, mac, ...rest] = token.split(".");
    if (rest.length || !/^\d{1,20}$/.test(family ?? "") || !nonce || !mac)
        return null;
    const expected = Buffer.from(refreshTokenMac(family, nonce));
    const given = Buffer.from(mac);
    return expected.length === given.length && node_crypto_1.default.timingSafeEqual(expected, given) ? family : null;
};
exports.refreshTokenFamily = refreshTokenFamily;
const hashClientSecret = (secret) => (0, util_1.hashOAuth2Token)(secret);
exports.hashClientSecret = hashClientSecret;
const pkceChallenge = (verifier) => node_crypto_1.default.createHash("sha256").update(verifier).digest("base64url");
exports.pkceChallenge = pkceChallenge;
function clientCredentialsOf(req) {
    const body = (req.body ?? {});
    const basic = req.headers.authorization?.match(/^Basic\s+(.+)$/i);
    if (basic) {
        const decoded = Buffer.from(basic[1], "base64").toString("utf8");
        const split = decoded.indexOf(":");
        if (split !== -1)
            return {
                client_id: decodeURIComponent(decoded.slice(0, split)),
                client_secret: decodeURIComponent(decoded.slice(split + 1)),
            };
    }
    return {
        client_id: typeof body.client_id === "string" ? body.client_id : undefined,
        client_secret: typeof body.client_secret === "string" && body.client_secret ? body.client_secret : undefined,
    };
}
async function authenticateClient(req, secretOptional) {
    const { client_id, client_secret } = clientCredentialsOf(req);
    if (!client_id || !/^\d{1,20}$/.test(client_id))
        throw (0, exports.OAuth2Error)("invalid_client", "Unknown client", 401);
    const app = await database_1.Application.findOne({
        where: { id: client_id },
        select: {
            id: true,
            name: true,
            owner_id: true,
            flags: true,
            redirect_uris: true,
            client_secret_hash: true,
            team: { id: true, owner_user_id: true },
        },
        relations: { team: true },
    });
    if (!app)
        throw (0, exports.OAuth2Error)("invalid_client", "Unknown client", 401);
    if (client_secret === undefined) {
        if (secretOptional(app))
            return app;
        throw (0, exports.OAuth2Error)("invalid_client", "Missing client_secret", 401);
    }
    const expected = Buffer.from(app.client_secret_hash ?? "");
    const given = Buffer.from((0, exports.hashClientSecret)(client_secret));
    if (expected.length !== given.length || !node_crypto_1.default.timingSafeEqual(expected, given))
        throw (0, exports.OAuth2Error)("invalid_client", "Invalid client_secret", 401);
    return app;
}
const isPublicClient = (app) => (Number(app.flags ?? 0) & exports.PUBLIC_OAUTH2_CLIENT) === exports.PUBLIC_OAUTH2_CLIENT;
exports.isPublicClient = isPublicClient;
async function issueOAuth2Token(opts) {
    const id = util_1.Snowflake.generate();
    const access_token = (0, exports.randomOAuth2Token)();
    const refresh_token = opts.refresh ? (0, exports.signRefreshToken)(id) : undefined;
    await database_1.OAuth2Token.delete({ refresh_token_hash: (0, typeorm_1.IsNull)(), expires_at: (0, typeorm_1.LessThan)(new Date()) });
    await database_1.OAuth2Token.create({
        id,
        user_id: opts.user_id,
        application_id: opts.application_id,
        authorization_id: opts.authorization_id,
        scopes: opts.scopes,
        access_token_hash: (0, util_1.hashOAuth2Token)(access_token),
        refresh_token_hash: refresh_token ? (0, util_1.hashOAuth2Token)(refresh_token) : null,
        code_hash: opts.code_hash ?? null,
        expires_at: new Date(Date.now() + exports.OAUTH2_TOKEN_TTL * 1000),
        created_at: new Date(),
    }).save();
    return (0, exports.oauth2TokenResponse)(access_token, opts.scopes, refresh_token);
}
const oauth2TokenResponse = (access_token, scopes, refresh_token) => ({
    token_type: "Bearer",
    access_token,
    expires_in: exports.OAUTH2_TOKEN_TTL,
    ...(refresh_token && { refresh_token }),
    scope: scopes.join(" "),
});
exports.oauth2TokenResponse = oauth2TokenResponse;
async function revokeOAuth2Grant(user_id, application_id) {
    await database_1.OAuth2Token.delete({ user_id, application_id });
    const authorization = await database_1.ApplicationAuthorization.findOne({
        where: { user_id, application_id },
    });
    if (!authorization || authorization.integration_type === 1)
        return;
    await database_1.ApplicationAuthorization.delete({ id: authorization.id });
    await (0, util_1.emitEvent)({
        event: "OAUTH2_TOKEN_DELETE",
        user_id,
        data: { id: authorization.id, application_id },
    });
}
const oauth2User = (user, scopes) => ({
    ...user.toPartialUser(),
    flags: Number(user.flags ?? 0),
    premium_type: user.premium_type ?? 0,
    mfa_enabled: !!user.mfa_enabled,
    locale: user.settings?.locale ?? "en-US",
    ...(scopes.includes("email") && { email: user.email ?? null, verified: !!user.verified }),
});
exports.oauth2User = oauth2User;
//# sourceMappingURL=oauth2.js.map