import { VoiceState } from "@spacebar/database";
export declare enum PublicVoiceStateEnum {
    user_id = 0,
    suppress = 1,
    session_id = 2,
    self_video = 3,
    self_mute = 4,
    self_deaf = 5,
    self_stream = 6,
    request_to_speak_timestamp = 7,
    mute = 8,
    deaf = 9,
    channel_id = 10,
    guild_id = 11,
    connected_at = 12
}
export type PublicVoiceStateKeys = keyof typeof PublicVoiceStateEnum;
export declare const PublicVoiceStateProjection: PublicVoiceStateKeys[];
export type PublicVoiceState = Pick<VoiceState, PublicVoiceStateKeys>;
//# sourceMappingURL=VoiceState.d.ts.map