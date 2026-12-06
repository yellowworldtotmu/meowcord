"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const fieldCaps_1 = require("@spacebar/api/util/utility/fieldCaps");
const router = (0, express_1.Router)({ mergeParams: true });
const toResponse = (guild_id, settings) => ({
    guild_id,
    enabled: settings?.enabled ?? false,
    welcome_message: settings?.welcome_message ?? { author_ids: [], message: "" },
    new_member_actions: settings?.new_member_actions ?? [],
    resource_channels: settings?.resource_channels ?? [],
});
router.get("/", (0, middlewares_1.route)({}), async (req, res) => {
    const { guild_id } = req.params;
    await (0, util_1.getPermission)(req.user_id, guild_id);
    const guild = await database_1.Guild.findOneOrFail({
        where: { id: guild_id },
        select: { id: true, home_settings: true },
    });
    res.json(toResponse(guild_id, guild.home_settings));
});
router.put("/", (0, middlewares_1.route)({ permission: "MANAGE_GUILD" }), async (req, res) => {
    const { guild_id } = req.params;
    (0, fieldCaps_1.newMemberWelcomeCaps)(req.body);
    const guild = await database_1.Guild.findOneOrFail({
        where: { id: guild_id },
        select: { id: true, home_settings: true },
    });
    const settings = toResponse(guild_id, {
        ...toResponse(guild_id, guild.home_settings),
        ...req.body,
    });
    await database_1.Guild.update({ id: guild_id }, { home_settings: settings });
    res.json(settings);
});
exports.default = router;
//# sourceMappingURL=new-member-welcome.js.map