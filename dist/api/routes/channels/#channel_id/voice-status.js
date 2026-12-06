"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const schemas_1 = require("@spacebar/schemas");
const lambert_server_1 = require("lambert-server");
const router = (0, express_1.Router)({ mergeParams: true });
router.put("/", (0, middlewares_1.route)({ responses: { 204: {}, 400: {}, 403: {}, 404: {} } }), async (req, res) => {
    const channel = await database_1.Channel.findOneOrFail({
        where: { id: req.params.channel_id },
        select: { id: true, guild_id: true, type: true },
    });
    if (!channel.guild_id || channel.type !== schemas_1.ChannelType.GUILD_VOICE)
        throw util_1.DiscordApiErrors.UNKNOWN_CHANNEL;
    const raw = req.body?.status;
    if (raw != null && typeof raw !== "string")
        throw new lambert_server_1.HTTPError("status must be a string", 400);
    const status = raw?.trim() ? raw.slice(0, 500) : null;
    const permissions = await (0, util_1.getPermission)(req.user_id, channel.guild_id, channel.id);
    const connected = await database_1.VoiceState.exists({
        where: { user_id: req.user_id, channel_id: channel.id },
    });
    if (!permissions.has("MANAGE_CHANNELS") && !(connected && permissions.has("SET_VOICE_CHANNEL_STATUS")))
        throw util_1.DiscordApiErrors.MISSING_PERMISSIONS.withParams("SET_VOICE_CHANNEL_STATUS");
    if (!connected || !permissions.has("SET_VOICE_CHANNEL_STATUS"))
        permissions.assertMfa("MANAGE_CHANNELS");
    await database_1.Channel.update({ id: channel.id }, { status });
    await (0, util_1.emitEvent)({
        event: "VOICE_CHANNEL_STATUS_UPDATE",
        guild_id: channel.guild_id,
        data: { id: channel.id, guild_id: channel.guild_id, status },
    });
    res.sendStatus(204);
});
exports.default = router;
//# sourceMappingURL=voice-status.js.map