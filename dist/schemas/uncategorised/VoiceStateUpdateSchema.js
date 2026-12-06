"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.VoiceStateUpdateSchema = void 0;
exports.VoiceStateUpdateSchema = {
    $guild_id: String,
    $channel_id: String,
    self_mute: Boolean,
    self_deaf: Boolean,
    $self_video: Boolean, //required in docs but bots don't always send it
    $preferred_region: String,
    $preferred_regions: [String],
    $tracks: [Object],
    $request_to_speak_timestamp: Date,
    $suppress: Boolean,
    $flags: Number,
};
//# sourceMappingURL=VoiceStateUpdateSchema.js.map