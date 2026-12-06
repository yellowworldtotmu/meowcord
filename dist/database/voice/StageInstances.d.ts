import { StageInstance } from "../entities/StageInstance";
export declare class StageInstances {
    static emptyTimeout: number;
    private static emptyTimers;
    static get(channelId: string): Promise<StageInstance | null>;
    static create(guildId: string, channelId: string, topic: string, privacyLevel?: number, scheduledEventId?: string | null, notifyHostId?: string | null): Promise<{
        id: string;
        guild_id: string;
        channel_id: string;
        topic: string;
        privacy_level: number;
        discoverable_disabled: boolean;
        guild_scheduled_event_id: string | null;
        invite_code: null;
    }>;
    static speakersChanged(channelId: string): Promise<void>;
    private static cancelEmptyTimer;
    static update(channelId: string, changes: Partial<Pick<StageInstance, "topic" | "privacy_level">>): Promise<{
        id: string;
        guild_id: string;
        channel_id: string;
        topic: string;
        privacy_level: number;
        discoverable_disabled: boolean;
        guild_scheduled_event_id: string | null;
        invite_code: null;
    } | undefined>;
    static delete(channelId: string): Promise<void>;
    static clear(): Promise<void>;
}
//# sourceMappingURL=StageInstances.d.ts.map