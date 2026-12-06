"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const schemas_1 = require("@spacebar/schemas");
const extensions_1 = require("@spacebar/extensions");
const router = (0, express_1.Router)({ mergeParams: true });
//TODO need more testing when community guild and voice stage channel are working
router.get("/", (0, middlewares_1.route)({
    responses: {
        200: {},
        403: {
            body: "APIErrorResponse",
        },
        404: {
            body: "APIErrorResponse",
        },
    },
}), async (req, res) => {
    const { guild_id } = req.params;
    const user_id = req.params.user_id === "@me" ? req.user_id : req.params.user_id;
    if (!(await database_1.Member.existsBy({ id: req.user_id, guild_id })))
        throw util_1.DiscordApiErrors.UNKNOWN_GUILD;
    const voiceState = await database_1.VoiceState.findOne({ where: { guild_id, user_id } });
    if (!voiceState?.channel_id)
        throw util_1.DiscordApiErrors.UNKNOWN_VOICE_STATE;
    if (user_id !== req.user_id && !(await (0, util_1.getPermission)(req.user_id, guild_id, voiceState.channel_id)).has("VIEW_CHANNEL"))
        throw util_1.DiscordApiErrors.UNKNOWN_VOICE_STATE;
    const member = await database_1.Member.findOne({
        where: { id: user_id, guild_id },
        relations: { user: true, roles: true },
    });
    return res.json({ ...voiceState.toPublicVoiceState(), member: member?.toPublicMember() });
});
router.patch("/", (0, middlewares_1.route)({
    requestBody: "VoiceStateModifySchema",
    responses: {
        204: {},
        400: {
            body: "APIErrorResponse",
        },
        403: {
            body: "APIErrorResponse",
        },
        404: {
            body: "APIErrorResponse",
        },
    },
}), async (req, res) => {
    const body = req.body;
    const { guild_id } = req.params;
    const self = req.params.user_id === "@me" || req.params.user_id === req.user_id;
    const user_id = self ? req.user_id : req.params.user_id;
    const matches = (state) => !!state?.channel_id && (!body.channel_id || body.channel_id === state.channel_id);
    let voiceState = await database_1.VoiceState.findOne({ where: { guild_id, user_id } });
    if (self)
        for (let attempt = 0; !matches(voiceState) && attempt < 30; attempt++) {
            await (0, extensions_1.sleep)(100);
            voiceState = await database_1.VoiceState.findOne({ where: { guild_id, user_id } });
        }
    if (!voiceState?.channel_id || (body.channel_id && body.channel_id !== voiceState.channel_id))
        throw util_1.DiscordApiErrors.UNKNOWN_VOICE_STATE;
    const channel = await database_1.Channel.findOneOrFail({ where: { guild_id, id: voiceState.channel_id } });
    if (channel.type !== schemas_1.ChannelType.GUILD_STAGE_VOICE)
        throw util_1.DiscordApiErrors.CANNOT_EXECUTE_ON_THIS_CHANNEL_TYPE;
    const perms = await (0, util_1.getPermission)(req.user_id, guild_id, channel.id);
    if (self) {
        if ("request_to_speak_timestamp" in body) {
            if (body.request_to_speak_timestamp)
                perms.hasThrow("REQUEST_TO_SPEAK");
            voiceState.request_to_speak_timestamp = body.request_to_speak_timestamp ? new Date(body.request_to_speak_timestamp) : null;
        }
        if (body.suppress === false && voiceState.suppress)
            perms.hasThrow("MUTE_MEMBERS");
        if (body.suppress !== undefined)
            voiceState.suppress = body.suppress;
    }
    else {
        perms.hasThrow("MUTE_MEMBERS");
        if (body.suppress === false) {
            const handRaised = voiceState.suppress && !!voiceState.request_to_speak_timestamp;
            const invited = voiceState.suppress || !!voiceState.request_to_speak_timestamp;
            if (handRaised)
                voiceState.request_to_speak_timestamp = null;
            else if (invited)
                voiceState.request_to_speak_timestamp = body.request_to_speak_timestamp ? new Date(body.request_to_speak_timestamp) : new Date();
            voiceState.suppress = false;
        }
        else if (body.suppress === true) {
            voiceState.suppress = true;
            voiceState.request_to_speak_timestamp = null;
        }
    }
    if (body.self_video === false)
        voiceState.self_video = false;
    if (body.self_stream === false)
        voiceState.self_stream = false;
    await voiceState.save();
    if (body.self_stream === false)
        await database_1.GoLiveStreams.end(user_id);
    await database_1.VoiceChannels.publish(voiceState);
    await database_1.StageInstances.speakersChanged(channel.id);
    return res.sendStatus(204);
});
exports.default = router;
//# sourceMappingURL=index.js.map