"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const typeorm_1 = require("typeorm");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({ responses: { 200: {} } }), async (req, res) => {
    const raw = req.query.guild_ids;
    const guildIds = (Array.isArray(raw) ? raw : raw ? String(raw).split(",") : [])
        .map(String)
        .filter((id) => /^\d+$/.test(id))
        .slice(0, 200);
    if (!guildIds.length)
        return res.json([]);
    const rows = await database_1.GuildScheduledEventUser.find({
        where: { user_id: req.user_id, guild_id: (0, typeorm_1.In)(guildIds) },
    });
    res.json(rows.map((row) => row.toJSON()));
});
exports.default = router;
//# sourceMappingURL=scheduled-events.js.map