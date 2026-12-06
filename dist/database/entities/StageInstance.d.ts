import { BaseClass } from "./BaseClass";
import { Channel } from "./Channel";
import { Guild } from "./Guild";
export declare class StageInstance extends BaseClass {
    guild_id: string;
    guild: Guild;
    channel_id: string;
    channel: Channel;
    topic: string;
    privacy_level: number;
    guild_scheduled_event_id?: string | null;
    toJSON(): {
        id: string;
        guild_id: string;
        channel_id: string;
        topic: string;
        privacy_level: number;
        discoverable_disabled: boolean;
        guild_scheduled_event_id: string | null;
        invite_code: null;
    };
}
//# sourceMappingURL=StageInstance.d.ts.map