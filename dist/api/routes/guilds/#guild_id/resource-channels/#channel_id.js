"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const fieldCaps_1 = require("@spacebar/api/util/utility/fieldCaps");
const router = (0, express_1.Router)({ mergeParams: true });
router.put("/", (0, middlewares_1.route)({ permission: "MANAGE_GUILD" }), async (req, res) => {
    const { guild_id, channel_id } = req.params;
    const { icon } = (req.body ?? {});
    const caps = (0, fieldCaps_1.fieldCaps)();
    caps.text("icon", icon, 64);
    caps.check();
    const guild = await database_1.Guild.findOneOrFail({ where: { id: guild_id }, select: { id: true, home_settings: true } });
    const resource = guild.home_settings?.resource_channels.find((item) => item.channel_id === channel_id);
    if (!guild.home_settings || !resource)
        throw util_1.DiscordApiErrors.UNKNOWN_CHANNEL;
    resource.icon = icon ?? null;
    if (icon)
        resource.emoji = null;
    await database_1.Guild.update({ id: guild_id }, { home_settings: guild.home_settings });
    res.json(resource);
});
exports.default = router;
//# sourceMappingURL=#channel_id.js.map