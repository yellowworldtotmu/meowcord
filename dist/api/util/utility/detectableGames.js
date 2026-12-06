"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getDetectableGames = getDetectableGames;
exports.getDetectableGamesById = getDetectableGamesById;
const games_1 = require("./games");
async function getDetectableGames() {
    return (await games_1.DetectableGames.load()).games;
}
async function getDetectableGamesById(ids) {
    const { byId } = await games_1.DetectableGames.load();
    return ids.map((id) => byId.get(id)).filter((game) => !!game);
}
//# sourceMappingURL=detectableGames.js.map