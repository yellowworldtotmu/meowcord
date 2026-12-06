"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const util_1 = require("@spacebar/api/util");
const database_1 = require("@spacebar/database");
const util_2 = require("@spacebar/util");
const router = (0, express_1.Router)({ mergeParams: true });
const FIELD_LIMITS = { grant_type: 64, code: 4096, code_verifier: 128, redirect_uri: 2048, refresh_token: 512, scope: 1024, client_id: 20, client_secret: 256 };
const field = (body, key) => (typeof body[key] === "string" && body[key] ? body[key] : undefined);
router.post("/", (0, express_1.urlencoded)({ extended: false }), (0, middlewares_1.route)({
    authentication: "never",
    description: "Exchange an authorization code, refresh token or client credentials for an OAuth2 access token",
    responses: { 200: {}, 400: {}, 401: {} },
}), async (req, res) => {
    const body = (req.body ?? {});
    const oversized = Object.entries(FIELD_LIMITS).find(([key, max]) => typeof body[key] === "string" && body[key].length > max);
    if (oversized)
        throw (0, util_1.OAuth2Error)("invalid_request", `"${oversized[0]}" must be ${oversized[1]} or fewer characters.`);
    const grant_type = field(body, "grant_type");
    res.setHeader("Cache-Control", "no-store");
    if (grant_type === "authorization_code") {
        const code = field(body, "code");
        const code_verifier = field(body, "code_verifier");
        const app = await (0, util_1.authenticateClient)(req, (app) => (0, util_1.isPublicClient)(app) && !!code_verifier);
        const ticket = (0, util_1.readTicket)(code, "oauth2_code");
        if (!code || !ticket || ticket.app !== app.id)
            throw (0, util_1.OAuth2Error)("invalid_grant", 'Invalid "code" in request.');
        if (ticket.cc) {
            if (!code_verifier || !/^[A-Za-z0-9._~-]{43,128}$/.test(code_verifier))
                throw (0, util_1.OAuth2Error)("invalid_request", 'Missing or invalid "code_verifier" in request.');
            if ((0, util_1.pkceChallenge)(code_verifier) !== ticket.cc)
                throw (0, util_1.OAuth2Error)("invalid_grant", 'Invalid "code_verifier" in request.');
        }
        else if (code_verifier)
            throw (0, util_1.OAuth2Error)("invalid_grant", 'Invalid "code_verifier" in request.');
        if (ticket.redirect_uri && field(body, "redirect_uri") !== ticket.redirect_uri)
            throw (0, util_1.OAuth2Error)("invalid_grant", 'Invalid "redirect_uri" in request.');
        const code_hash = (0, util_2.hashOAuth2Token)(code);
        const reused = await database_1.OAuth2Token.findOne({ where: { code_hash }, select: { id: true } });
        if (reused) {
            await database_1.OAuth2Token.update({ id: reused.id }, { access_token_hash: (0, util_2.hashOAuth2Token)((0, util_1.randomOAuth2Token)()), refresh_token_hash: null, expires_at: new Date(Date.now() + util_1.OAUTH2_CODE_TTL * 1000) });
            throw (0, util_1.OAuth2Error)("invalid_grant", 'Invalid "code" in request.');
        }
        const authorization = await database_1.ApplicationAuthorization.findOne({
            where: { user_id: ticket.uid, application_id: app.id },
        });
        if (!authorization)
            throw (0, util_1.OAuth2Error)("invalid_grant", 'Invalid "code" in request.');
        const token = await (0, util_1.issueOAuth2Token)({
            user_id: ticket.uid,
            application_id: app.id,
            authorization_id: authorization.id,
            scopes: ticket.scopes,
            refresh: true,
            code_hash,
        }).catch((e) => {
            if (e.code === "23505")
                throw (0, util_1.OAuth2Error)("invalid_grant", 'Invalid "code" in request.');
            throw e;
        });
        const guild = ticket.guild_id
            ? await database_1.Guild.findOne({
                where: { id: ticket.guild_id },
                select: { id: true, name: true, icon: true, owner_id: true, features: true },
            })
            : null;
        return res.json({ ...token, ...(guild && { guild }) });
    }
    if (grant_type === "refresh_token") {
        const refresh_token = field(body, "refresh_token");
        const app = await (0, util_1.authenticateClient)(req, util_1.isPublicClient);
        const row = refresh_token
            ? await database_1.OAuth2Token.findOne({
                where: { refresh_token_hash: (0, util_2.hashOAuth2Token)(refresh_token), application_id: app.id },
            })
            : null;
        if (!row) {
            const family = refresh_token ? (0, util_1.refreshTokenFamily)(refresh_token) : null;
            if (family)
                await database_1.OAuth2Token.delete({ id: family, application_id: app.id });
            throw (0, util_1.OAuth2Error)("invalid_grant", 'Invalid "refresh_token" in request.');
        }
        const access_token = (0, util_1.randomOAuth2Token)();
        const next_refresh_token = (0, util_1.signRefreshToken)(row.id);
        const { affected } = await database_1.OAuth2Token.update({ id: row.id, refresh_token_hash: row.refresh_token_hash }, {
            access_token_hash: (0, util_2.hashOAuth2Token)(access_token),
            refresh_token_hash: (0, util_2.hashOAuth2Token)(next_refresh_token),
            expires_at: new Date(Date.now() + util_1.OAUTH2_TOKEN_TTL * 1000),
        });
        if (!affected) {
            await database_1.OAuth2Token.delete({ id: row.id, application_id: app.id });
            throw (0, util_1.OAuth2Error)("invalid_grant", 'Invalid "refresh_token" in request.');
        }
        return res.json((0, util_1.oauth2TokenResponse)(access_token, row.scopes, next_refresh_token));
    }
    if (grant_type === "client_credentials") {
        const app = await (0, util_1.authenticateClient)(req, () => false);
        const requested = [...new Set((field(body, "scope") ?? "identify").split(/[\s+]+/).filter(Boolean))];
        if (!requested.length || requested.some((scope) => !util_1.CLIENT_CREDENTIALS_SCOPES.includes(scope)))
            throw (0, util_1.invalidScopeError)();
        return res.json(await (0, util_1.issueOAuth2Token)({
            user_id: app.team?.owner_user_id ?? app.owner_id,
            application_id: app.id,
            scopes: requested,
            refresh: false,
        }));
    }
    throw (0, util_1.OAuth2Error)("unsupported_grant_type", 'Unsupported "grant_type" in request.');
});
exports.default = router;
//# sourceMappingURL=index.js.map