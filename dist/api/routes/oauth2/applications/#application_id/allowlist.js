"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const HTTPError_1 = require("lambert-server/HTTPError");
const typeorm_1 = require("typeorm");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const schemas_1 = require("@spacebar/schemas");
const router = (0, express_1.Router)({ mergeParams: true });
const MAX_TESTERS = 50;
const ownedApplication = async (req) => {
    const app = await database_1.Application.findOne({
        where: { id: req.params.application_id },
        select: { id: true, owner_id: true },
    });
    if (!app)
        throw util_1.DiscordApiErrors.UNKNOWN_APPLICATION;
    if (app.owner_id !== req.user_id)
        throw util_1.DiscordApiErrors.ACTION_NOT_AUTHORIZED_ON_APPLICATION;
    return app;
};
const serialize = (tester) => ({
    user: tester.user.toPublicUser(),
    state: tester.state,
});
router.get("/", (0, middlewares_1.route)({ responses: { 200: {}, 403: { body: "APIErrorResponse" } } }), async (req, res) => {
    const app = await ownedApplication(req);
    const testers = await database_1.ApplicationTester.find({
        where: { application_id: app.id },
        relations: { user: true },
        order: { created_at: "ASC" },
    });
    res.json(testers.map(serialize));
});
router.post("/", (0, middlewares_1.route)({
    requestBody: "ApplicationTesterAddSchema",
    responses: {
        200: {},
        400: { body: "APIErrorResponse" },
        403: { body: "APIErrorResponse" },
        404: { body: "APIErrorResponse" },
    },
}), async (req, res) => {
    const body = req.body;
    const app = await ownedApplication(req);
    const username = body.username.trim().replace(/^@/, "");
    const discriminator = body.discriminator && Number(body.discriminator) !== 0 ? String(body.discriminator).padStart(4, "0") : "0";
    const user = await database_1.User.findOne({
        where: discriminator === "0" ? { discriminator, username: (0, typeorm_1.ILike)(username.replace(/[\\%_]/g, "\\$&")) } : { discriminator, username },
    });
    if (!user || user.bot)
        throw util_1.DiscordApiErrors.UNKNOWN_USER;
    if (user.id === req.user_id)
        throw new HTTPError_1.HTTPError("You already have access to your own application.", 400);
    const friends = await database_1.Relationship.exists({
        where: { from_id: req.user_id, to_id: user.id, type: schemas_1.RelationshipType.FRIEND },
    });
    if (!friends)
        throw new HTTPError_1.HTTPError("You can only add friends as testers.", 400);
    if (!(await database_1.ApplicationTester.exists({ where: { application_id: app.id, user_id: user.id } }))) {
        if ((await database_1.ApplicationTester.count({ where: { application_id: app.id } })) >= MAX_TESTERS)
            throw new HTTPError_1.HTTPError(`Applications can have up to ${MAX_TESTERS} testers.`, 400);
        await database_1.ApplicationTester.create({
            application_id: app.id,
            user_id: user.id,
            state: database_1.ApplicationTesterState.ACCEPTED,
        }).save();
    }
    const tester = await database_1.ApplicationTester.findOneOrFail({
        where: { application_id: app.id, user_id: user.id },
        relations: { user: true },
    });
    res.json(serialize(tester));
});
router.delete("/:user_id", (0, middlewares_1.route)({ responses: { 204: {}, 403: { body: "APIErrorResponse" } } }), async (req, res) => {
    const app = await ownedApplication(req);
    await database_1.ApplicationTester.delete({
        application_id: app.id,
        user_id: req.params.user_id,
    });
    res.sendStatus(204);
});
exports.default = router;
//# sourceMappingURL=allowlist.js.map