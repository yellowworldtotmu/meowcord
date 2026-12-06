"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const util_1 = require("@spacebar/api/util");
const Discovery_1 = require("@spacebar/api/util/handlers/Discovery");
const database_1 = require("@spacebar/database");
const util_2 = require("@spacebar/util");
const router = (0, express_1.Router)({ mergeParams: true });
// the code can also be a template link (discord.new/<code>); codes this instance doesn't know are looked up on discord
router.get("/:template_code", (0, middlewares_1.route)({
    // the /template/<code> page shows the template before anyone logs in
    authentication: "optional",
    responses: {
        200: {
            body: "Template",
        },
        403: {
            body: "APIErrorResponse",
        },
        404: {
            body: "APIErrorResponse",
        },
    },
}), async (req, res) => {
    const { template_code } = req.params;
    const template = await (0, util_1.resolveGuildTemplate)(template_code);
    res.json(template);
});
router.post("/:template_code", (0, middlewares_1.route)({ requestBody: "GuildTemplateCreateSchema" }), async (req, res) => {
    const { template_code } = req.params;
    const body = req.body;
    const { maxGuilds } = util_2.Config.get().limits.user;
    const guild_count = await database_1.Member.count({ where: { id: req.user_id } });
    if (guild_count >= maxGuilds)
        throw util_2.DiscordApiErrors.MAXIMUM_GUILDS.withParams(maxGuilds);
    const template = await (0, util_1.resolveGuildTemplate)(template_code);
    await (0, util_1.enforceNameAutomod)({ user_id: req.user_id, name: body.name ?? template.serialized_source_guild?.name, field: "name", source: "guild_name" });
    const guild = await database_1.Guild.createGuild({
        ...template.serialized_source_guild,
        // body comes after the template
        ...body,
        owner_id: req.user_id,
        source_guild_id: template.source_guild_id,
    });
    await (0, util_1.applyTemplateSettings)(guild.id, template.serialized_source_guild);
    await database_1.Member.addToGuild(req.user_id, guild.id);
    (0, Discovery_1.reindexDiscoverySoon)(guild.id);
    if (template instanceof database_1.Template)
        await database_1.Template.update({ code: template.code }, { usage_count: (template.usage_count ?? 0) + 1 });
    res.status(201).json(await database_1.Guild.findOneOrFail({
        where: { id: guild.id },
        relations: { roles: true, channels: true },
    }));
});
exports.default = router;
//# sourceMappingURL=index.js.map