"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const util_1 = require("@spacebar/api/util");
const Discovery_1 = require("@spacebar/api/util/handlers/Discovery");
const database_1 = require("@spacebar/database");
const util_2 = require("@spacebar/util");
const router = (0, express_1.Router)({ mergeParams: true });
//TODO: create default channel
router.post("/", (0, middlewares_1.route)({
    requestBody: "GuildCreateSchema",
    right: "CREATE_GUILDS",
    responses: {
        201: {
            body: "GuildCreateResponse",
        },
        400: {
            body: "APIErrorResponse",
        },
        403: {
            body: "APIErrorResponse",
        },
    },
}), async (req, res) => {
    const body = req.body;
    await (0, util_1.enforceNameAutomod)({ user_id: req.user_id, name: body.name, field: "name", source: "guild_name" });
    const { maxGuilds } = util_2.Config.get().limits.user;
    const guild_count = await database_1.Member.count({ where: { id: req.user_id } });
    const rights = await (0, util_2.getRights)(req.user_id);
    if (guild_count >= maxGuilds && !rights.has("MANAGE_GUILDS")) {
        throw util_2.DiscordApiErrors.MAXIMUM_GUILDS.withParams(maxGuilds);
    }
    const guild = await database_1.Guild.createGuild({
        ...body,
        owner_id: req.user_id,
        source_guild_id: null,
    });
    await database_1.Member.addToGuild(req.user_id, guild.id);
    (0, Discovery_1.reindexDiscoverySoon)(guild.id);
    res.status(201).json(guild);
});
exports.default = router;
//# sourceMappingURL=index.js.map