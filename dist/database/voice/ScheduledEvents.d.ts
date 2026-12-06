import { GuildScheduledEvent, GuildScheduledEventEntityType, GuildScheduledEventStatus } from "../entities/GuildScheduledEvent";
export declare class ScheduledEvents {
    private static sweeper?;
    private static sweeping;
    private static stopping;
    static userCounts(eventIds: string[]): Promise<Map<string, number>>;
    static serialize(event: GuildScheduledEvent): Promise<{
        id: string;
        guild_id: string;
        channel_id: string | null;
        creator_id: string | null;
        creator?: import("../../schemas").PublicUser | undefined;
        name: string;
        description: string | null;
        scheduled_start_time: string;
        scheduled_end_time: string | null;
        auto_start: boolean;
        privacy_level: number;
        status: GuildScheduledEventStatus;
        entity_type: GuildScheduledEventEntityType;
        entity_id: string | null;
        entity_metadata: {
            location?: string;
        } | null;
        sku_ids: never[];
        image: string | null;
        recurrence_rule: Record<string, unknown> | null;
        guild_scheduled_event_exceptions: import("../entities/GuildScheduledEvent").GuildScheduledEventException[];
        user_count?: number | undefined;
    }>;
    static forGuilds(guildIds: string[]): Promise<GuildScheduledEvent[]>;
    static publish(event: GuildScheduledEvent, type: "GUILD_SCHEDULED_EVENT_CREATE" | "GUILD_SCHEDULED_EVENT_UPDATE" | "GUILD_SCHEDULED_EVENT_DELETE"): Promise<{
        id: string;
        guild_id: string;
        channel_id: string | null;
        creator_id: string | null;
        creator?: import("../../schemas").PublicUser | undefined;
        name: string;
        description: string | null;
        scheduled_start_time: string;
        scheduled_end_time: string | null;
        auto_start: boolean;
        privacy_level: number;
        status: GuildScheduledEventStatus;
        entity_type: GuildScheduledEventEntityType;
        entity_id: string | null;
        entity_metadata: {
            location?: string;
        } | null;
        sku_ids: never[];
        image: string | null;
        recurrence_rule: Record<string, unknown> | null;
        guild_scheduled_event_exceptions: import("../entities/GuildScheduledEvent").GuildScheduledEventException[];
        user_count?: number | undefined;
    }>;
    static setStatus(event: GuildScheduledEvent, status: GuildScheduledEventStatus, changes?: Partial<Pick<GuildScheduledEvent, "entity_id">>): Promise<{
        id: string;
        guild_id: string;
        channel_id: string | null;
        creator_id: string | null;
        creator?: import("../../schemas").PublicUser | undefined;
        name: string;
        description: string | null;
        scheduled_start_time: string;
        scheduled_end_time: string | null;
        auto_start: boolean;
        privacy_level: number;
        status: GuildScheduledEventStatus;
        entity_type: GuildScheduledEventEntityType;
        entity_id: string | null;
        entity_metadata: {
            location?: string;
        } | null;
        sku_ids: never[];
        image: string | null;
        recurrence_rule: Record<string, unknown> | null;
        guild_scheduled_event_exceptions: import("../entities/GuildScheduledEvent").GuildScheduledEventException[];
        user_count?: number | undefined;
    }>;
    static nextOccurrence(event: GuildScheduledEvent): {
        scheduled_start_time: Date;
        scheduled_end_time: Date | null;
    } | null;
    static stageStarted(eventId: string | null | undefined, guildId: string, stageInstanceId: string): Promise<void>;
    static channelEnded(channelId: string): Promise<void>;
    static sweep(): Promise<void>;
    private static sweepOnce;
    static startSweeper(intervalMs?: number): void;
}
//# sourceMappingURL=ScheduledEvents.d.ts.map