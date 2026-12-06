"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const ApplicationWidgets_1 = require("@spacebar/api/util/handlers/ApplicationWidgets");
// Per-user values for an application's profile widget, the ones its fields read with value_type "data".
// The application's bot sets them with its token, and the owner can set them from their own account.
const router = (0, express_1.Router)({ mergeParams: true });
const resolve = async (req) => {
    const app = await database_1.Application.findOne({
        where: { id: req.params.application_id },
        relations: { bot: true },
    });
    if (!app)
        throw util_1.DiscordApiErrors.UNKNOWN_APPLICATION;
    if (req.user_id !== app.owner_id && req.user_id !== app.bot?.id)
        throw util_1.DiscordApiErrors.ACTION_NOT_AUTHORIZED_ON_APPLICATION;
    const userId = req.params.user_id === "@me" ? req.user_id : req.params.user_id;
    if (!(await database_1.User.exists({ where: { id: userId } })))
        throw util_1.DiscordApiErrors.UNKNOWN_USER;
    return { app, userId };
};
const toResponse = (identity, applicationId, userId) => ({
    application_id: applicationId,
    user_id: userId,
    username: identity?.username ?? null,
    data: identity?.data ?? {},
    updated_at: identity?.updated_at ?? null,
});
const parseUsername = (value) => {
    if (value === undefined)
        return undefined;
    if (value === null || value === "")
        return null;
    if (typeof value !== "string" || value.length > ApplicationWidgets_1.MAX_WIDGET_TEXT)
        throw (0, util_1.FieldErrors)({
            username: {
                code: "BASE_TYPE_BAD_LENGTH",
                message: `Must be up to ${ApplicationWidgets_1.MAX_WIDGET_TEXT} characters long.`,
            },
        });
    return value;
};
router.get("/", (0, middlewares_1.route)({ responses: { 200: {}, 403: { body: "APIErrorResponse" } } }), async (req, res) => {
    const { app, userId } = await resolve(req);
    res.json(toResponse(await database_1.ApplicationIdentity.findOne({ where: { application_id: app.id, user_id: userId } }), app.id, userId));
});
// PUT replaces every value, PATCH changes only the keys it sends and removes the ones set to null.
const save = (merge) => async (req, res) => {
    const { app, userId } = await resolve(req);
    if (!req.body || typeof req.body !== "object" || Array.isArray(req.body))
        throw (0, util_1.FieldErrors)({ body: { code: "BASE_TYPE_INVALID", message: "Must be an object." } });
    const body = req.body;
    const input = body.data === undefined ? {} : body.data;
    (0, ApplicationWidgets_1.parseIdentityData)(input);
    const existing = await database_1.ApplicationIdentity.findOne({
        where: { application_id: app.id, user_id: userId },
    });
    const removed = merge ? Object.keys(input).filter((key) => input[key] === null) : [];
    const merged = merge ? { ...existing?.data, ...input } : input;
    const data = (0, ApplicationWidgets_1.parseIdentityData)(Object.fromEntries(Object.entries(merged).filter(([key]) => !removed.includes(key))));
    const username = parseUsername(body.username);
    const identity = database_1.ApplicationIdentity.create({
        application_id: app.id,
        user_id: userId,
        data,
        username: username === undefined ? (merge ? existing?.username : null) : username,
        updated_at: new Date(),
    });
    await database_1.ApplicationIdentity.save(identity);
    res.json(toResponse(identity, app.id, userId));
};
router.put("/", (0, middlewares_1.route)({
    responses: { 200: {}, 400: { body: "APIErrorResponse" }, 403: { body: "APIErrorResponse" } },
}), save(false));
router.patch("/", (0, middlewares_1.route)({
    responses: { 200: {}, 400: { body: "APIErrorResponse" }, 403: { body: "APIErrorResponse" } },
}), save(true));
router.delete("/", (0, middlewares_1.route)({ responses: { 204: {}, 403: { body: "APIErrorResponse" } } }), async (req, res) => {
    const { app, userId } = await resolve(req);
    await database_1.ApplicationIdentity.delete({ application_id: app.id, user_id: userId });
    res.sendStatus(204);
});
exports.default = router;
//# sourceMappingURL=widget-data.js.map