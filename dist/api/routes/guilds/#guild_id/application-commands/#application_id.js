"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const ApplicationCommands_1 = require("@spacebar/api/util/handlers/ApplicationCommands");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({ permission: "MANAGE_GUILD" }), async (req, res) => {
    const guildId = req.params.guild_id;
    const applicationId = req.params.application_id;
    if (!(await database_1.Member.exists({ where: { guild_id: guildId, id: applicationId } })))
        throw util_1.DiscordApiErrors.UNKNOWN_APPLICATION;
    const index = await (0, ApplicationCommands_1.buildCommandIndex)([applicationId], { guildId });
    const permissions = await database_1.ApplicationCommandPermission.find({
        where: { guild_id: guildId, application_id: applicationId },
    });
    res.json({
        application_commands: index.application_commands,
        permissions: permissions.map((p) => p.toJSON()),
    });
});
exports.default = router;
//# sourceMappingURL=#application_id.js.map