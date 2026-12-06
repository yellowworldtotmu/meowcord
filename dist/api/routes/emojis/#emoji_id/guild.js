"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({
    responses: {
        200: {},
        404: {
            body: "APIErrorResponse",
        },
    },
}), async (req, res) => {
    const { emoji_id } = req.params;
    const emoji = await database_1.Emoji.findOne({
        where: { id: emoji_id },
        relations: { guild: { emojis: true } },
    });
    if (!emoji)
        throw util_1.DiscordApiErrors.UNKNOWN_EMOJI;
    const guild = await emoji.guild?.toDiscoverableGuild();
    if (!guild)
        throw util_1.DiscordApiErrors.UNKNOWN_GUILD;
    res.json(guild);
});
exports.default = router;
//# sourceMappingURL=guild.js.map