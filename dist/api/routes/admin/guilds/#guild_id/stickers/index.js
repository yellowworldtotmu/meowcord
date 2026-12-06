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
    description: "List a server's stickers, up to 1,000",
}), async (req, res) => {
    const guild_id = req.params.guild_id;
    await database_1.Guild.findOneOrFail({ where: { id: guild_id }, select: { id: true } });
    const stickers = await database_1.Sticker.find({
        where: { guild_id },
        select: { id: true, name: true, description: true, tags: true, format_type: true, available: true, user_id: true },
        order: { id: "ASC" },
        take: LIMIT + 1,
    });
    res.json({
        truncated: stickers.length > LIMIT,
        stickers: stickers.slice(0, LIMIT).map((sticker) => ({
            id: sticker.id,
            name: sticker.name,
            description: sticker.description ?? null,
            tags: sticker.tags ?? "",
            format_type: sticker.format_type,
            available: sticker.available ?? true,
            url: `/stickers/${sticker.id}.${sticker.format_type === 4 ? "gif" : "png"}`,
        })),
    });
});
exports.default = router;
//# sourceMappingURL=index.js.map