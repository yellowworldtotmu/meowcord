"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({}), async (req, res) => {
    const rows = await database_1.Member.createQueryBuilder("bot")
        .select("bot.guild_id", "guild_id")
        .addSelect("bot.id", "application_id")
        .innerJoin("bot.user", "user", "user.bot = true")
        .innerJoin(database_1.Member, "me", "me.guild_id = bot.guild_id AND me.id = :user_id", {
        user_id: req.user_id,
    })
        .getRawMany();
    const result = {};
    for (const { guild_id, application_id } of rows)
        (result[guild_id] ??= []).push(`${application_id}`);
    res.json(result);
});
exports.default = router;
//# sourceMappingURL=integration-application-ids.js.map