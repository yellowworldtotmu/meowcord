"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const util_1 = require("@spacebar/api/util");
const database_1 = require("@spacebar/database");
const util_2 = require("@spacebar/util");
const router = (0, express_1.Router)({ mergeParams: true });
router.post("/", (0, express_1.urlencoded)({ extended: false }), (0, middlewares_1.route)({
    authentication: "never",
    description: "Revoke an OAuth2 access or refresh token, invalidating every token the application holds for that user",
    responses: { 200: {}, 400: {}, 401: {} },
}), async (req, res) => {
    const body = (req.body ?? {});
    const app = await (0, util_1.authenticateClient)(req, util_1.isPublicClient);
    if (typeof body.token !== "string" || !body.token)
        throw (0, util_1.OAuth2Error)("invalid_request", 'Missing "token" in request.');
    if (body.token.length > 512)
        throw (0, util_1.OAuth2Error)("invalid_request", '"token" must be 512 or fewer characters.');
    const hash = (0, util_2.hashOAuth2Token)(body.token);
    const row = await database_1.OAuth2Token.findOne({
        where: [
            { access_token_hash: hash, application_id: app.id },
            { refresh_token_hash: hash, application_id: app.id },
        ],
        select: { id: true, user_id: true, application_id: true },
    });
    if (row)
        await (0, util_1.revokeOAuth2Grant)(row.user_id, row.application_id);
    res.json({});
});
exports.default = router;
//# sourceMappingURL=revoke.js.map