"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.stageModerator = void 0;
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const schemas_1 = require("@spacebar/schemas");
const lambert_server_1 = require("lambert-server");
const router = (0, express_1.Router)({ mergeParams: true });
const stageModerator = async (userId, channelId) => {
    const channel = await database_1.Channel.findOne({
        where: { id: channelId },
        select: { id: true, guild_id: true, type: true },
    });
    if (!channel?.guild_id || channel.type !== schemas_1.ChannelType.GUILD_STAGE_VOICE)
        throw util_1.DiscordApiErrors.UNKNOWN_CHANNEL;
    const permissions = await (0, util_1.getPermission)(userId, channel.guild_id, channel.id);
    if (!permissions.has("VIEW_CHANNEL"))
        throw util_1.DiscordApiErrors.UNKNOWN_CHANNEL;
    const moderator = permissions.has("MANAGE_CHANNELS") && permissions.has("MUTE_MEMBERS") && permissions.has("MOVE_MEMBERS");
    if (moderator)
        permissions.assertMfa("MANAGE_CHANNELS");
    return {
        channel,
        permissions,
        moderator,
    };
};
exports.stageModerator = stageModerator;
router.get("/", (0, middlewares_1.route)({ responses: { 200: {} } }), (req, res) => {
    res.json([]);
});
router.post("/", (0, middlewares_1.route)({ responses: { 200: {}, 400: {}, 403: {}, 404: {} } }), async (req, res) => {
    const { channel_id, topic, privacy_level, guild_scheduled_event_id, send_start_notification } = req.body ?? {};
    if (typeof channel_id !== "string")
        throw new lambert_server_1.HTTPError("channel_id is required", 400);
    if (typeof topic !== "string" || !topic.trim() || topic.length > 120)
        throw new lambert_server_1.HTTPError("topic must be 1-120 characters", 400);
    if (guild_scheduled_event_id != null && (typeof guild_scheduled_event_id !== "string" || !/^\d{1,20}$/.test(guild_scheduled_event_id)))
        throw new lambert_server_1.HTTPError("guild_scheduled_event_id must be a snowflake", 400);
    const { channel, moderator, permissions } = await (0, exports.stageModerator)(req.user_id, channel_id);
    if (!moderator)
        throw util_1.DiscordApiErrors.MISSING_PERMISSIONS;
    if (await database_1.StageInstances.get(channel.id))
        throw util_1.DiscordApiErrors.STAGE_ALREADY_OPEN;
    const notifyHostId = send_start_notification === true && permissions.has("MENTION_EVERYONE") ? req.user_id : null;
    res.json(await database_1.StageInstances.create(channel.guild_id, channel.id, topic.trim(), Number(privacy_level ?? 2), guild_scheduled_event_id ?? null, notifyHostId));
});
exports.default = router;
//# sourceMappingURL=index.js.map