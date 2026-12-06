"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const HTTPError_1 = require("lambert-server/HTTPError");
const middlewares_1 = require("@spacebar/api/middlewares");
const Application_1 = require("@spacebar/api/util/handlers/Application");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const router = (0, express_1.Router)({ mergeParams: true });
// TODO: actually make this be correct - this is just a copy paste of /applications/:id/index.ts minus delete
router.get("/", (0, middlewares_1.route)({
    responses: {
        200: {
            body: "Application",
        },
        400: {
            body: "APIErrorResponse",
        },
    },
}), async (req, res) => {
    const app = await database_1.Application.findOneOrFail({
        where: { id: req.user_id },
        relations: { owner: true, bot: true },
    });
    return res.json((0, Application_1.toOwnedApplication)(app));
});
router.patch("/", (0, middlewares_1.route)({
    requestBody: "ApplicationModifySchema",
    responses: {
        200: {
            body: "Application",
        },
        400: {
            body: "APIErrorResponse",
        },
    },
}), async (req, res) => {
    const body = req.body;
    const ownerOnly = Object.keys(body).find((key) => !["description", "icon", "cover_image", "tags"].includes(key));
    if (ownerOnly)
        throw new HTTPError_1.HTTPError(`${ownerOnly} can only be changed by the application's owner`, 403);
    const app = await database_1.Application.findOneOrFail({
        where: { id: req.user_id },
        relations: { owner: true, bot: true },
    });
    if (body.icon) {
        body.icon = await (0, util_1.handleFile)(`/app-icons/${app.id}`, body.icon);
    }
    if (body.cover_image) {
        body.cover_image = await (0, util_1.handleFile)(`/app-icons/${app.id}`, body.cover_image);
    }
    if (body.tags) {
        body.tags = [...new Set(body.tags.map((tag) => tag.trim()).filter(Boolean))];
        if (body.tags.some((tag) => tag.length > 20))
            throw new HTTPError_1.HTTPError("Tags can be up to 20 characters long", 400);
    }
    if (app.bot && body.description !== undefined) {
        app.bot.assign({ bio: body.description });
        await app.bot.save();
    }
    app.assign(body);
    if (body.tags !== undefined)
        app.tags = body.tags;
    await app.save();
    return res.json((0, Application_1.toOwnedApplication)(app));
});
exports.default = router;
//# sourceMappingURL=@me.js.map