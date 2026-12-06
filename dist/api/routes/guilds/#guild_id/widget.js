"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const express_1 = require("express");
const router = (0, express_1.Router)({ mergeParams: true });
// https://discord.com/developers/docs/resources/guild#get-guild-widget-settings
router.get("/", (0, middlewares_1.route)({
    responses: {
        200: {
            body: "GuildWidgetSettingsResponse",
        },
        404: {
            body: "APIErrorResponse",
        },
    },
}), async (req, res) => {
    const { guild_id } = req.params;
    const guild = await database_1.Guild.findOneOrFail({ where: { id: guild_id } });
    return res.json({
        enabled: guild.widget_enabled || false,
        channel_id: guild.widget_channel_id || null,
    });
});
// https://discord.com/developers/docs/resources/guild#modify-guild-widget
router.patch("/", (0, middlewares_1.route)({
    requestBody: "WidgetModifySchema",
    permission: "MANAGE_GUILD",
    responses: {
        200: {
            body: "WidgetModifySchema",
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
    const { guild_id } = req.params;
    if (body.channel_id && !/^\d{1,20}$/.test(body.channel_id))
        throw (0, util_1.FieldErrors)({
            channel_id: {
                code: "NUMBER_TYPE_COERCE",
                message: `Value "${body.channel_id}" is not snowflake.`,
            },
        });
    const [guild] = await Promise.all([
        database_1.Guild.findOneOrFail({
            where: { id: guild_id },
            select: { id: true, widget_enabled: true, widget_channel_id: true },
        }),
        body.channel_id ? database_1.Channel.findOneOrFail({ where: { id: body.channel_id, guild_id }, select: { id: true } }) : undefined,
    ]);
    if (body.enabled !== undefined)
        guild.widget_enabled = body.enabled;
    if (body.channel_id !== undefined)
        guild.widget_channel_id = body.channel_id || null;
    await database_1.Guild.update({ id: guild_id }, { widget_enabled: guild.widget_enabled, widget_channel_id: guild.widget_channel_id });
    // Widget invite for the widget_channel_id gets created as part of the /guilds/{guild.id}/widget.json request
    return res.json({ enabled: guild.widget_enabled, channel_id: guild.widget_channel_id ?? null });
});
exports.default = router;
//# sourceMappingURL=widget.js.map