"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const util_1 = require("@spacebar/api/util");
const database_1 = require("@spacebar/database");
const util_2 = require("@spacebar/util");
const schemas_1 = require("@spacebar/schemas");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({
    oauth2: [],
    description: "Get the current OAuth2 authorization of a bearer token",
    responses: { 200: {}, 401: { body: "APIErrorResponse" } },
}), async (req, res) => {
    if (!req.oauth2)
        throw new util_2.ApiError("401: Unauthorized", 0, 401);
    const { application_id, scopes, expires_at } = req.oauth2;
    const app = await database_1.Application.findOneOrFail({ where: { id: application_id } });
    const user = scopes.includes("identify")
        ? await database_1.User.findOneOrFail({
            where: { id: req.user_id },
            select: Object.fromEntries(schemas_1.PrivateUserProjection.map((i) => [i, true])),
            relations: { avatar_decoration: true, settings: true },
        })
        : undefined;
    res.json({
        application: {
            id: app.id,
            name: app.name,
            icon: app.icon ?? null,
            description: app.description ?? "",
            type: null,
            bot_public: app.bot_public ?? true,
            bot_require_code_grant: app.bot_require_code_grant ?? false,
            verify_key: app.verify_key,
            flags: app.flags ?? 0,
            hook: app.hook,
        },
        scopes,
        expires: expires_at.toISOString(),
        ...(user && { user: (0, util_1.oauth2User)(user, scopes) }),
    });
});
exports.default = router;
//# sourceMappingURL=@me.js.map