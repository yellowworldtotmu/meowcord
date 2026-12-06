"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const util_1 = require("@spacebar/api/util");
const database_1 = require("@spacebar/database");
const util_2 = require("@spacebar/util");
const router = (0, express_1.Router)({ mergeParams: true });
router.post("/", (0, middlewares_1.route)({
    description: "Reset the application's OAuth2 client secret",
    responses: {
        200: {},
        400: { body: "APIErrorResponse" },
        403: { body: "APIErrorResponse" },
    },
}), async (req, res) => {
    const app = await database_1.Application.findOneOrFail({
        where: { id: req.params.application_id },
        select: { id: true, owner_id: true },
    });
    if (app.owner_id !== req.user_id)
        throw util_2.DiscordApiErrors.ACTION_NOT_AUTHORIZED_ON_APPLICATION;
    await (0, util_1.requireMfaIfEnabled)(req);
    const secret = (0, util_1.randomOAuth2Token)();
    await database_1.Application.update({ id: app.id }, { client_secret_hash: (0, util_1.hashClientSecret)(secret) });
    res.json({ secret });
});
exports.default = router;
//# sourceMappingURL=reset.js.map