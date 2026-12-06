"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const typeorm_1 = require("typeorm");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const router = (0, express_1.Router)({ mergeParams: true });
const LIMIT = 1000;
router.get("/", (0, middlewares_1.route)({
    right: "MANAGE_GUILDS",
    spacebarOnly: true,
    description: "List a server's custom emoji, up to 1,000, with who uploaded each",
}), async (req, res) => {
    const guild_id = req.params.guild_id;
    await database_1.Guild.findOneOrFail({ where: { id: guild_id }, select: { id: true } });
    const emojis = await database_1.Emoji.find({
        where: { guild_id },
        select: { id: true, name: true, animated: true, available: true, managed: true, user_id: true },
        order: { id: "ASC" },
        take: LIMIT + 1,
    });
    const shown = emojis.slice(0, LIMIT);
    const uploaderIds = [...new Set(shown.map((emoji) => emoji.user_id).filter(Boolean))];
    const uploaders = new Map((uploaderIds.length ? await database_1.User.find({ where: { id: (0, typeorm_1.In)(uploaderIds) }, select: { id: true, username: true, global_name: true } }) : []).map((user) => [user.id, user]));
    res.json({
        truncated: emojis.length > LIMIT,
        emojis: shown.map((emoji) => ({
            id: emoji.id,
            name: emoji.name,
            animated: emoji.animated,
            available: emoji.available,
            managed: emoji.managed,
            uploader: emoji.user_id
                ? { id: emoji.user_id, username: uploaders.get(emoji.user_id)?.username ?? null, global_name: uploaders.get(emoji.user_id)?.global_name ?? null }
                : null,
        })),
    });
});
exports.default = router;
//# sourceMappingURL=index.js.map