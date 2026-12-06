"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const Application_1 = require("@spacebar/api/util/handlers/Application");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const extensions_1 = require("@spacebar/extensions");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({
    responses: {
        200: {
            body: "APIApplicationArray",
        },
    },
}), async (req, res) => {
    const results = await database_1.Application.find({
        where: { owner: { id: req.user_id } },
        relations: { owner: true, bot: true },
    });
    res.json(results.map(Application_1.toOwnedApplication));
});
router.post("/", (0, middlewares_1.route)({
    requestBody: "ApplicationCreateSchema",
    responses: {
        200: {
            body: "Application",
        },
    },
}), async (req, res) => {
    const body = req.body;
    const app = database_1.Application.create({
        name: (0, extensions_1.trimSpecial)(body.name),
        description: "",
        bot_public: true,
        owner: req.user,
        verify_key: "IMPLEMENTME",
        flags: 0,
    });
    await (0, util_1.createAppBotUser)(app, req);
    await (0, Application_1.ensureInteractionKeys)(app.id);
    app.verify_key = (await database_1.Application.findOneOrFail({
        where: { id: app.id },
        select: { id: true, verify_key: true },
    })).verify_key;
    res.json((0, Application_1.toOwnedApplication)(app));
});
exports.default = router;
//# sourceMappingURL=index.js.map