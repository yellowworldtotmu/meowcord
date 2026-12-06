import { VoiceState } from "../entities/VoiceState";
export declare class VoiceChannels {
    static startTime(channelId: string): Promise<number | null>;
    static occupancyChanged(guildId: string | null | undefined, channelId: string | null | undefined, userId: string, joined: boolean, connectedAt?: number | null): Promise<void>;
    static publish(voiceState: VoiceState, extra?: {
        channel_id?: string | null;
    }): Promise<void>;
    static setServerMute(guildId: string, userId: string, changes: {
        mute?: boolean;
        deaf?: boolean;
    }): Promise<void>;
    static evict(guildId: string, channelId: string): Promise<void>;
    static leaveCall(channelId: string, userId: string): Promise<boolean>;
    static move(guildId: string, userId: string, channelId: string | null): Promise<boolean>;
}
//# sourceMappingURL=VoiceChannels.d.ts.map