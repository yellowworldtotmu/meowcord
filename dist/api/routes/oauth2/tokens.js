"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const typeorm_1 = require("typeorm");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const Application_1 = require("@spacebar/api/util/handlers/Application");
const router = (0, express_1.Router)({ mergeParams: true });
const serialize = (authorization) => ({
    id: authorization.id,
    scopes: authorization.scopes,
    application: (0, Application_1.toPublicApplication)(authorization.application),
});
router.get("/", (0, middlewares_1.route)({
    query: {
        application_ids: {
            type: "array",
            description: "The applications to return authorizations for (max 50)",
        },
    },
    responses: { 200: {} },
}), async (req, res) => {
    const ids = [req.query.application_ids ?? []]
        .flat()
        .flatMap((id) => String(id).split(","))
        .filter((id) => /^\d{1,20}$/.test(id));
    const authorizations = await database_1.ApplicationAuthorization.find({
        where: { user_id: req.user_id, ...(ids.length && { application_id: (0, typeorm_1.In)(ids.slice(0, 50)) }) },
        relations: { application: { bot: true } },
        order: { created_at: "DESC" },
    });
    res.json(authorizations.map(serialize));
});
router.get("/:token_id", (0, middlewares_1.route)({ responses: { 200: {}, 404: { body: "APIErrorResponse" } } }), async (req, res) => {
    const authorization = await database_1.ApplicationAuthorization.findOne({
        where: { id: req.params.token_id, user_id: req.user_id },
        relations: { application: { bot: true } },
    });
    if (!authorization)
        throw new util_1.ApiError("Unknown token", 10012, 404);
    res.json(serialize(authorization));
});
router.delete("/:token_id", (0, middlewares_1.route)({ responses: { 204: {}, 404: { body: "APIErrorResponse" } } }), async (req, res) => {
    const authorization = await database_1.ApplicationAuthorization.findOne({
        where: { id: req.params.token_id, user_id: req.user_id },
    });
    if (!authorization)
        throw new util_1.ApiError("Unknown token", 10012, 404);
    await database_1.OAuth2Token.delete({
        user_id: req.user_id,
        application_id: authorization.application_id,
    });
    await database_1.ApplicationAuthorization.delete({ id: authorization.id });
    await (0, util_1.emitEvent)({
        event: "OAUTH2_TOKEN_DELETE",
        user_id: req.user_id,
        data: { id: authorization.id, application_id: authorization.application_id },
    });
    if (authorization.integration_type === 1)
        await (0, util_1.emitEvent)({
            event: "USER_APPLICATION_REMOVE",
            user_id: req.user_id,
            data: { application_id: authorization.application_id },
        });
    res.sendStatus(204);
});
exports.default = router;
//# sourceMappingURL=tokens.js.map