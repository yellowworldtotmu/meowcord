"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const schemas_1 = require("@spacebar/schemas");
const typeorm_1 = require("typeorm");
const util_1 = require("@spacebar/util");
const isPrivate = (guild_id) => guild_id === "@me" || guild_id === "null";
const router = (0, express_1.Router)({ mergeParams: true });
// GET doesn't exist on discord.com
router.get("/", (0, middlewares_1.route)({
    responses: {
        200: {},
        404: {},
    },
}), async (req, res) => {
    const guild_id = req.params.guild_id;
    if (isPrivate(guild_id)) {
        const user = await database_1.User.findOne({
            where: { id: req.user_id },
            select: { id: true, private_channel_settings: true },
        });
        return res.json((0, database_1.userGuildSettingsEntry)(user?.private_channel_settings ?? schemas_1.DefaultUserGuildSettings, null));
    }
    const member = await database_1.Member.findOneOrFail({
        where: { id: req.user_id, guild_id },
        select: { settings: true },
    });
    const guild = await database_1.Guild.findOne({
        where: { id: guild_id },
        select: { id: true, default_message_notifications: true },
    });
    return res.json((0, database_1.userGuildSettingsEntry)(member.settings, guild_id, guild?.default_message_notifications));
});
router.patch("/", (0, middlewares_1.route)({
    requestBody: "UserGuildSettingsSchema",
    responses: {
        200: {},
        400: {
            body: "APIErrorResponse",
        },
        404: {
            body: "APIErrorResponse",
        },
    },
}), async (req, res) => {
    const body = req.body;
    const guild_id = req.params.guild_id;
    const channel_ids = Object.keys(body.channel_overrides ?? {});
    if (isPrivate(guild_id)) {
        if (channel_ids.length &&
            (await database_1.Recipient.count({
                where: { user_id: req.user_id, channel_id: (0, typeorm_1.In)(channel_ids) },
            })) !== channel_ids.length)
            throw util_1.DiscordApiErrors.UNKNOWN_CHANNEL;
        return res.json(await database_1.Member.updateGuildSettings(req.user_id, null, body));
    }
    if (channel_ids.length && (await database_1.Channel.count({ where: { id: (0, typeorm_1.In)(channel_ids), guild_id } })) !== channel_ids.length)
        throw util_1.DiscordApiErrors.UNKNOWN_CHANNEL;
    res.json(await database_1.Member.updateGuildSettings(req.user_id, guild_id, body));
});
exports.default = router;
//# sourceMappingURL=settings.js.map