"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const ApplicationCommands_1 = require("@spacebar/api/util/handlers/ApplicationCommands");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({}), async (req, res) => {
    const guildId = req.params.guild_id;
    if (!(await database_1.Member.exists({ where: { guild_id: guildId, id: req.user_id } })))
        throw util_1.DiscordApiErrors.UNKNOWN_GUILD;
    const bots = await database_1.Member.find({
        where: { guild_id: guildId, user: { bot: true } },
        select: { id: true },
    });
    res.json(await (0, ApplicationCommands_1.buildCommandIndex)(bots.map((m) => m.id), { guildId, context: 0, integrationType: 0, userId: req.user_id }));
});
exports.default = router;
//# sourceMappingURL=application-command-index.js.map