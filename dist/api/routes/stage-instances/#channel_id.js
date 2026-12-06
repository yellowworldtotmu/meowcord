"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const lambert_server_1 = require("lambert-server");
const index_1 = require("./index");
const router = (0, express_1.Router)({ mergeParams: true });
const instanceFor = async (req) => {
    const instance = await database_1.StageInstances.get(req.params.channel_id);
    if (!instance)
        throw util_1.DiscordApiErrors.UNKNOWN_STAGE_INSTANCE;
    return instance.toJSON();
};
router.get("/", (0, middlewares_1.route)({ responses: { 200: {}, 404: {} } }), async (req, res) => {
    await (0, index_1.stageModerator)(req.user_id, req.params.channel_id);
    res.json(await instanceFor(req));
});
router.patch("/", (0, middlewares_1.route)({ responses: { 200: {}, 400: {}, 403: {}, 404: {} } }), async (req, res) => {
    const { moderator } = await (0, index_1.stageModerator)(req.user_id, req.params.channel_id);
    if (!moderator)
        throw util_1.DiscordApiErrors.MISSING_PERMISSIONS.withParams("MANAGE_CHANNELS");
    await instanceFor(req);
    const changes = {};
    if (typeof req.body?.topic === "string" && req.body.topic.length > 120)
        throw new lambert_server_1.HTTPError("topic must be 1-120 characters", 400);
    if (typeof req.body?.topic === "string" && req.body.topic.trim())
        changes.topic = req.body.topic.trim();
    if (req.body?.privacy_level != null)
        changes.privacy_level = Number(req.body.privacy_level);
    res.json(await database_1.StageInstances.update(req.params.channel_id, changes));
});
router.delete("/", (0, middlewares_1.route)({ responses: { 204: {}, 403: {}, 404: {} } }), async (req, res) => {
    const { moderator } = await (0, index_1.stageModerator)(req.user_id, req.params.channel_id);
    if (!moderator)
        throw util_1.DiscordApiErrors.MISSING_PERMISSIONS.withParams("MANAGE_CHANNELS");
    const { guild_id } = await instanceFor(req);
    await database_1.StageInstances.delete(req.params.channel_id);
    await database_1.VoiceChannels.evict(guild_id, req.params.channel_id);
    res.sendStatus(204);
});
exports.default = router;
//# sourceMappingURL=#channel_id.js.map