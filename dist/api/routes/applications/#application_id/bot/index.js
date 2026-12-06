"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const IdentityModeration_1 = require("@spacebar/util/util/IdentityModeration");
const express_1 = require("express");
const HTTPError_1 = require("lambert-server/HTTPError");
const middlewares_1 = require("@spacebar/api/middlewares");
const util_1 = require("@spacebar/api/util");
const database_1 = require("@spacebar/database");
const util_2 = require("@spacebar/util");
const router = (0, express_1.Router)({ mergeParams: true });
router.post("/", (0, middlewares_1.route)({
    responses: {
        204: {
            body: "TokenOnlyResponse",
        },
        400: {
            body: "APIErrorResponse",
        },
    },
}), async (req, res) => {
    const app = await database_1.Application.findOneOrFail({
        where: { id: req.params.application_id },
        relations: { owner: true, bot: true },
    });
    if (app.owner.id != req.user_id)
        throw util_2.DiscordApiErrors.ACTION_NOT_AUTHORIZED_ON_APPLICATION;
    if (app.bot)
        throw new HTTPError_1.HTTPError("This application already has a bot", 400);
    const user = await (0, util_2.createAppBotUser)(app, req);
    res.send({
        token: await (0, util_2.generateToken)(user.id),
    });
});
router.post("/reset", (0, middlewares_1.route)({
    responses: {
        200: {
            body: "TokenResponse",
        },
        400: {
            body: "APIErrorResponse",
        },
    },
}), async (req, res) => {
    const app = await database_1.Application.findOneOrFail({
        where: { id: req.params.application_id },
        relations: { bot: true },
    });
    if (!app.bot)
        throw util_2.DiscordApiErrors.OAUTH2_APPLICATION_BOT_ABSENT;
    if (app.owner_id != req.user_id)
        throw util_2.DiscordApiErrors.ACTION_NOT_AUTHORIZED_ON_APPLICATION;
    await (0, util_1.requireMfaIfEnabled)(req);
    app.bot.data = { hash: undefined, valid_tokens_since: new Date() };
    await app.bot.save();
    await (0, util_1.revokeSessions)(app.bot.id);
    const token = await (0, util_2.generateToken)(app.bot.id);
    res.json({ token }).status(200);
});
router.patch("/", (0, middlewares_1.route)({
    requestBody: "BotModifySchema",
    responses: {
        200: {
            body: "PublicUser",
        },
        400: {
            body: "APIErrorResponse",
        },
    },
}), async (req, res) => {
    const body = req.body;
    if (!body.avatar?.trim())
        delete body.avatar;
    if (body.username?.trim() == "") {
        throw (0, util_2.FieldErrors)({
            username: {
                code: "BASE_TYPE_REQUIRED",
                message: req.t("common:field.BASE_TYPE_REQUIRED"),
            },
        });
    }
    const app = await database_1.Application.findOneOrFail({
        where: { id: req.params.application_id },
        relations: { bot: true, owner: true },
    });
    if (!app.bot)
        throw util_2.DiscordApiErrors.BOT_ONLY_ENDPOINT;
    if (app.owner.id != req.user_id)
        throw util_2.DiscordApiErrors.ACTION_NOT_AUTHORIZED_ON_APPLICATION;
    (0, IdentityModeration_1.assertIdentityNameAllowed)(body.username);
    if (body.avatar)
        body.avatar = await (0, util_2.handleFile)(`/avatars/${app.id}`, body.avatar);
    const before = JSON.stringify(app.bot.toPublicUser());
    app.bot.assign(body);
    await app.bot.save();
    if (JSON.stringify(app.bot.toPublicUser()) !== before)
        await (0, util_2.broadcastUserUpdate)(app.bot.id);
    res.json(app.bot.toPublicUser());
});
exports.default = router;
//# sourceMappingURL=index.js.map