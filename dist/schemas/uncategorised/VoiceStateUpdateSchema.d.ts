export interface VoiceStateUpdateSchema {
    guild_id?: string;
    channel_id?: string;
    self_mute: boolean;
    self_deaf: boolean;
    self_video?: boolean;
    preferred_region?: string;
    preferred_regions?: string[];
    tracks?: {
        type: string;
        rid: string;
        quality: number;
    }[];
    request_to_speak_timestamp?: Date;
    suppress?: boolean;
    flags?: number;
}
export declare const VoiceStateUpdateSchema: {
    $guild_id: StringConstructor;
    $channel_id: StringConstructor;
    self_mute: BooleanConstructor;
    self_deaf: BooleanConstructor;
    $self_video: BooleanConstructor;
    $preferred_region: StringConstructor;
    $preferred_regions: StringConstructor[];
    $tracks: ObjectConstructor[];
    $request_to_speak_timestamp: DateConstructor;
    $suppress: BooleanConstructor;
    $flags: NumberConstructor;
};
//# sourceMappingURL=VoiceStateUpdateSchema.d.ts.map