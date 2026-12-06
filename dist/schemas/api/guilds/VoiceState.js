"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.PublicVoiceStateProjection = exports.PublicVoiceStateEnum = void 0;
var PublicVoiceStateEnum;
(function (PublicVoiceStateEnum) {
    PublicVoiceStateEnum[PublicVoiceStateEnum["user_id"] = 0] = "user_id";
    PublicVoiceStateEnum[PublicVoiceStateEnum["suppress"] = 1] = "suppress";
    PublicVoiceStateEnum[PublicVoiceStateEnum["session_id"] = 2] = "session_id";
    PublicVoiceStateEnum[PublicVoiceStateEnum["self_video"] = 3] = "self_video";
    PublicVoiceStateEnum[PublicVoiceStateEnum["self_mute"] = 4] = "self_mute";
    PublicVoiceStateEnum[PublicVoiceStateEnum["self_deaf"] = 5] = "self_deaf";
    PublicVoiceStateEnum[PublicVoiceStateEnum["self_stream"] = 6] = "self_stream";
    PublicVoiceStateEnum[PublicVoiceStateEnum["request_to_speak_timestamp"] = 7] = "request_to_speak_timestamp";
    PublicVoiceStateEnum[PublicVoiceStateEnum["mute"] = 8] = "mute";
    PublicVoiceStateEnum[PublicVoiceStateEnum["deaf"] = 9] = "deaf";
    PublicVoiceStateEnum[PublicVoiceStateEnum["channel_id"] = 10] = "channel_id";
    PublicVoiceStateEnum[PublicVoiceStateEnum["guild_id"] = 11] = "guild_id";
    PublicVoiceStateEnum[PublicVoiceStateEnum["connected_at"] = 12] = "connected_at";
})(PublicVoiceStateEnum || (exports.PublicVoiceStateEnum = PublicVoiceStateEnum = {}));
exports.PublicVoiceStateProjection = Object.values(PublicVoiceStateEnum).filter((x) => typeof x === "string");
//# sourceMappingURL=VoiceState.js.map