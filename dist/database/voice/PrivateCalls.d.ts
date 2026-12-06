import { Message } from "../entities/Message";
import { VoiceState } from "../entities/VoiceState";
export declare class PrivateCalls {
    static endStaleCalls(): Promise<void>;
    static region(): string;
    static voiceStates(channelId: string): Promise<VoiceState[]>;
    static activeMessage(channelId: string): Promise<Message | null>;
    static ringing(channelId: string): string[];
    static payload(channelId: string, message: Message): {
        channel_id: string;
        message_id: string;
        region: string;
        ringing: string[];
        ongoing_rings: {
            [k: string]: {};
        };
    };
    static createPayload(channelId: string): Promise<{
        channel_id: string;
        message_id: string;
        region: string;
        ringing: string[];
        ongoing_rings: {
            [k: string]: {};
        };
        voice_states: import("@spacebar/schemas").PublicVoiceState[];
        embedded_activities: never[];
    } | null>;
    private static updateMessage;
    static activeFor(userId: string): Promise<(Record<string, unknown> | {
        channel_id: string;
        message_id: string;
        region: string;
        ringing: string[];
        ongoing_rings: {
            [k: string]: {};
        };
        voice_states: import("@spacebar/schemas").PublicVoiceState[];
        embedded_activities: never[];
    })[]>;
    private static reopenForRecipients;
    static join(channelId: string, userId: string): Promise<void>;
    private static joinNow;
    static leave(channelId: string): Promise<void>;
    private static leaveNow;
    private static update;
    static ring(channelId: string, ringerId: string, recipients?: string[] | null): Promise<void>;
    static stopRinging(channelId: string, recipients?: string[] | null): Promise<void>;
}
//# sourceMappingURL=PrivateCalls.d.ts.map