"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const HTTPError_1 = require("lambert-server/HTTPError");
const middlewares_1 = require("@spacebar/api/middlewares");
const util_1 = require("@spacebar/api/util");
const database_1 = require("@spacebar/database");
const util_2 = require("@spacebar/util");
const router = (0, express_1.Router)({ mergeParams: true });
router.post("/", (0, middlewares_1.route)({
    requestBody: "SendSoundboardSoundSchema",
    permission: ["SPEAK", "USE_SOUNDBOARD"],
    responses: {
        204: {},
        400: {
            body: "APIErrorResponse",
        },
        403: {
            body: "APIErrorResponse",
        },
    },
}), async (req, res) => {
    const { channel_id } = req.params;
    const body = req.body;
    const channel = await database_1.Channel.findOneOrFail({
        where: { id: channel_id },
        select: { id: true, guild_id: true },
    });
    const state = await database_1.VoiceState.findOne({ where: { user_id: req.user_id, channel_id } });
    if (!state)
        throw new HTTPError_1.HTTPError("You must be connected to this voice channel to play a sound", 400);
    if (state.deaf || state.self_deaf || state.mute || state.suppress)
        throw new HTTPError_1.HTTPError("You cannot play sounds while muted or deafened", 400);
    const standard = util_1.DEFAULT_SOUNDBOARD_SOUNDS.find((sound) => sound.sound_id === body.sound_id);
    const custom = standard ? null : await database_1.SoundboardSound.findOne({ where: { id: body.sound_id } });
    if (!standard && !custom)
        throw new HTTPError_1.HTTPError("Unknown Soundboard Sound", 404);
    if (custom && custom.guild_id !== channel.guild_id) {
        if (channel.guild_id)
            req.permission?.hasThrow("USE_EXTERNAL_SOUNDS");
        if (!(await database_1.Member.exists({ where: { id: req.user_id, guild_id: custom.guild_id } })))
            throw util_2.DiscordApiErrors.MISSING_ACCESS;
    }
    const sound = custom
        ? {
            sound_id: custom.id,
            volume: custom.volume,
            emoji_id: custom.emoji_id,
            emoji_name: custom.emoji_name,
            guild_id: custom.guild_id,
        }
        : { ...standard, guild_id: undefined };
    if (channel.guild_id)
        (0, util_1.trackSoundboardPlay)(channel.guild_id, sound.sound_id);
    await (0, util_2.emitEvent)({
        event: "VOICE_CHANNEL_EFFECT_SEND",
        guild_id: channel.guild_id ?? undefined,
        channel_id: channel.guild_id ? undefined : channel_id,
        data: {
            channel_id,
            guild_id: channel.guild_id ?? undefined,
            user_id: req.user_id,
            sound_id: sound.sound_id,
            sound_volume: sound.volume,
            source_guild_id: sound.guild_id,
            emoji: sound.emoji_id || sound.emoji_name ? { id: sound.emoji_id, name: sound.emoji_name } : null,
            animation_type: null,
            animation_id: null,
        },
    });
    res.sendStatus(204);
});
exports.default = router;
//# sourceMappingURL=send-soundboard-sound.js.map