"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const HTTPError_1 = require("lambert-server/HTTPError");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const util_2 = require("@spacebar/api/util");
const router = (0, express_1.Router)({ mergeParams: true });
const findGame = (req) => database_1.CustomGame.findOneOrFail({ where: { id: req.params.game_id } });
// a data: URI uploads new art, null removes it, leaving it out keeps it
const resolveArt = async (gameId, data, field) => {
    if (data === undefined)
        return undefined;
    if (data === null)
        return null;
    const hash = await (0, util_1.handleFile)(`/app-icons/${gameId}`, data);
    if (!hash)
        throw new HTTPError_1.HTTPError(`${field} must be a data: URI image`, 400);
    return hash;
};
router.patch("/", (0, middlewares_1.route)({
    right: "OPERATOR",
    spacebarOnly: true,
    requestBody: "AdminCustomGameUpdateSchema",
    description: "Change a custom game's name, aliases or art",
}), async (req, res) => {
    const body = req.body;
    const game = await findGame(req);
    if (body.name !== undefined) {
        if (!body.name.trim())
            throw new HTTPError_1.HTTPError("A game needs a name", 400);
        game.name = body.name.trim();
    }
    if (body.aliases !== undefined)
        game.aliases = (0, util_2.cleanGameAliases)(body.aliases);
    const icon = await resolveArt(game.id, body.icon_data, "icon_data");
    if (icon !== undefined)
        game.icon_hash = icon;
    const cover = await resolveArt(game.id, body.cover_data, "cover_data");
    if (cover !== undefined)
        game.cover_image_hash = cover;
    await game.save();
    util_2.DetectableGames.invalidateCustom();
    res.json((0, util_2.serializeCustomGame)(game));
});
router.delete("/", (0, middlewares_1.route)({
    right: "OPERATOR",
    spacebarOnly: true,
    description: "Remove a custom game; profiles and servers that list it stop showing it",
    responses: { 204: {} },
}), async (req, res) => {
    const game = await findGame(req);
    await database_1.CustomGame.delete({ id: game.id });
    util_2.DetectableGames.invalidateCustom();
    res.sendStatus(204);
});
exports.default = router;
//# sourceMappingURL=#game_id.js.map