"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({}), async (req, res) => {
    const { guild_id } = req.params;
    const [guild, member] = await Promise.all([database_1.Guild.findOne({ where: { id: guild_id } }), database_1.Member.findOne({ where: { guild_id, id: req.user_id } })]);
    if (!guild)
        throw util_1.DiscordApiErrors.UNKNOWN_GUILD;
    if (!member)
        throw util_1.DiscordApiErrors.MISSING_ACCESS;
    const theme = guild.theme ?? null;
    return res.json({
        theme,
        preset_id: theme?.preset_id ?? null,
        custom_user_theme_settings: theme?.custom_user_theme_settings ?? null,
        enabled: theme?.enabled ?? false,
    });
});
router.patch("/", (0, middlewares_1.route)({
    requestBody: "GuildThemeModifySchema",
    permission: "MANAGE_GUILD",
}), async (req, res) => {
    const { guild_id } = req.params;
    const guild = await database_1.Guild.findOne({ where: { id: guild_id } });
    if (!guild)
        throw util_1.DiscordApiErrors.UNKNOWN_GUILD;
    const body = req.body;
    const current = guild.theme;
    const custom = body.custom_user_theme_settings;
    const theme = {
        preset_id: body.preset_id === undefined ? (current?.preset_id ?? null) : body.preset_id,
        custom_user_theme_settings: custom === undefined
            ? (current?.custom_user_theme_settings ?? null)
            : custom && {
                colors: custom.colors,
                gradient_color_stops: custom.gradient_color_stops,
                gradient_angle: custom.gradient_angle ?? 0,
                base_mix: custom.base_mix ?? 0,
            },
        enabled: body.enabled ?? current?.enabled ?? false,
    };
    guild.theme = theme;
    await guild.save();
    await database_1.Guild.emitUpdate(guild_id);
    return res.json({
        theme,
        preset_id: theme.preset_id,
        custom_user_theme_settings: theme.custom_user_theme_settings,
        enabled: theme.enabled,
    });
});
exports.default = router;
//# sourceMappingURL=theme.js.map