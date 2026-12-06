"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const HTTPError_1 = require("lambert-server/HTTPError");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({
    responses: {
        200: {},
        404: {
            body: "APIErrorResponse",
        },
    },
}), async (req, res) => {
    const { sound_id, guild_id } = req.params;
    const sound = await database_1.SoundboardSound.findOne({ where: { id: sound_id, guild_id } });
    const guild = sound && (await database_1.Guild.findOne({ where: { id: guild_id }, relations: { emojis: true } }));
    const discoverable = await guild?.toDiscoverableGuild();
    if (!discoverable)
        throw new HTTPError_1.HTTPError("Unknown Guild", 404);
    res.json(discoverable);
});
exports.default = router;
//# sourceMappingURL=#guild_id.js.map