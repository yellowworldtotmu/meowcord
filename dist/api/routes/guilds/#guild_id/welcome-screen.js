"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({
    responses: {
        200: {
            body: "GuildWelcomeScreen",
        },
        404: {
            body: "APIErrorResponse",
        },
    },
}), async (req, res) => {
    const guild_id = req.params.guild_id;
    const guild = await database_1.Guild.findOneOrFail({ where: { id: guild_id } });
    await database_1.Member.IsInGuildOrFail(req.user_id, guild_id);
    res.json(guild.welcome_screen);
});
router.patch("/", (0, middlewares_1.route)({
    requestBody: "GuildUpdateWelcomeScreenSchema",
    permission: "MANAGE_GUILD",
    responses: {
        204: {},
        400: {
            body: "APIErrorResponse",
        },
        404: {
            body: "APIErrorResponse",
        },
    },
}), async (req, res) => {
    const guild_id = req.params.guild_id;
    const body = req.body;
    const guild = await database_1.Guild.findOneOrFail({ where: { id: guild_id } });
    if (body.enabled != undefined)
        guild.welcome_screen.enabled = body.enabled;
    if (body.description != undefined)
        guild.welcome_screen.description = body.description;
    if (body.welcome_channels != undefined) {
        // Ensure channels exist within the guild
        await Promise.all(body.welcome_channels?.map(({ channel_id }) => database_1.Channel.findOneOrFail({
            where: { id: channel_id, guild_id },
            select: { id: true },
        })) || []);
        guild.welcome_screen.welcome_channels = body.welcome_channels;
    }
    await guild.save();
    res.status(200).json(guild.welcome_screen);
});
exports.default = router;
//# sourceMappingURL=welcome-screen.js.map