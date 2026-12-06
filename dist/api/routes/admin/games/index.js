"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const HTTPError_1 = require("lambert-server/HTTPError");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const util_2 = require("@spacebar/api/util");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({
    right: "OPERATOR",
    spacebarOnly: true,
    description: "List the games admins added for users to put on their profiles and servers",
}), async (req, res) => {
    const games = await database_1.CustomGame.find({ order: { name: "ASC" } });
    res.json(games.map(util_2.serializeCustomGame));
});
router.post("/", (0, middlewares_1.route)({
    right: "OPERATOR",
    spacebarOnly: true,
    requestBody: "AdminCustomGameCreateSchema",
    description: "Add a custom game users can pick for their profile and server",
}), async (req, res) => {
    const body = req.body;
    const game = database_1.CustomGame.create({
        name: body.name.trim(),
        aliases: (0, util_2.cleanGameAliases)(body.aliases),
        created_by: req.user_id,
    });
    if (!game.name)
        throw new HTTPError_1.HTTPError("A game needs a name", 400);
    // the client loads game art from app-icons/<game id>/<hash>, like discord's own games
    if (body.icon_data && !(game.icon_hash = await (0, util_1.handleFile)(`/app-icons/${game.id}`, body.icon_data)))
        throw new HTTPError_1.HTTPError("icon_data must be a data: URI image", 400);
    if (body.cover_data && !(game.cover_image_hash = await (0, util_1.handleFile)(`/app-icons/${game.id}`, body.cover_data)))
        throw new HTTPError_1.HTTPError("cover_data must be a data: URI image", 400);
    await game.save();
    util_2.DetectableGames.invalidateCustom();
    res.status(201).json((0, util_2.serializeCustomGame)(game));
});
exports.default = router;
//# sourceMappingURL=index.js.map