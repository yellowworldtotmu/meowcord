"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const router = (0, express_1.Router)({ mergeParams: true });
const LIMIT = 1000;
router.get("/", (0, middlewares_1.route)({
    right: "MANAGE_GUILDS",
    spacebarOnly: true,
    description: "List a server's soundboard sounds, up to 1,000",
}), async (req, res) => {
    const guild_id = req.params.guild_id;
    await database_1.Guild.findOneOrFail({ where: { id: guild_id }, select: { id: true } });
    const sounds = await database_1.SoundboardSound.find({ where: { guild_id }, relations: { user: true }, order: { id: "ASC" }, take: LIMIT + 1 });
    res.json({
        truncated: sounds.length > LIMIT,
        sounds: sounds.slice(0, LIMIT).map((sound) => ({
            id: sound.id,
            name: sound.name,
            volume: sound.volume,
            emoji_id: sound.emoji_id ?? null,
            emoji_name: sound.emoji_name ?? null,
            available: sound.available,
            url: `/soundboard-sounds/${sound.id}`,
            uploader: sound.user ? { id: sound.user.id, username: sound.user.username, global_name: sound.user.global_name ?? null } : null,
        })),
    });
});
exports.default = router;
//# sourceMappingURL=index.js.map