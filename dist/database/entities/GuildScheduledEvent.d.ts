import { BaseClass } from "./BaseClass";
import { Guild } from "./Guild";
import { User } from "./User";
export declare enum GuildScheduledEventStatus {
    SCHEDULED = 1,
    ACTIVE = 2,
    COMPLETED = 3,
    CANCELED = 4
}
export declare enum GuildScheduledEventEntityType {
    STAGE_INSTANCE = 1,
    VOICE = 2,
    EXTERNAL = 3
}
export interface GuildScheduledEventException {
    event_exception_id: string;
    event_id: string;
    guild_id: string;
    original_scheduled_start_time: string;
    scheduled_start_time: string | null;
    scheduled_end_time: string | null;
    is_canceled: boolean;
}
export declare class GuildScheduledEvent extends BaseClass {
    guild_id: string;
    guild: Guild;
    channel_id: string | null;
    creator_id: string | null;
    creator?: User;
    name: string;
    description: string | null;
    scheduled_start_time: Date;
    scheduled_end_time: Date | null;
    privacy_level: number;
    status: GuildScheduledEventStatus;
    entity_type: GuildScheduledEventEntityType;
    entity_id: string | null;
    entity_metadata: {
        location?: string;
    } | null;
    image: string | null;
    recurrence_rule: Record<string, unknown> | null;
    exceptions: GuildScheduledEventException[];
    auto_start: boolean;
    toJSON(userCount?: number): {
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
        guild_scheduled_event_exceptions: GuildScheduledEventException[];
        user_count?: number | undefined;
    };
}
export declare class GuildScheduledEventUser extends BaseClass {
    guild_scheduled_event_id: string;
    event: GuildScheduledEvent;
    user_id: string;
    user?: User;
    guild_id: string;
    guild_scheduled_event_exception_id: string | null;
    response: number;
    toJSON(): {
        guild_scheduled_event_id: string;
        guild_scheduled_event_exception_id: string | null;
        user_id: string;
        response: number;
    };
}
//# sourceMappingURL=GuildScheduledEvent.d.ts.map