import { BaseClass } from "./BaseClass";
import { Channel } from "./Channel";
import { User } from "./User";
import { ReadStateFlags, ReadStateType } from "@spacebar/schemas";
export declare class ReadState extends BaseClass {
    channel_id: string;
    channel: Channel;
    user_id: string;
    user: User;
    last_message_id?: string;
    last_acked_id?: string;
    notifications_cursor: string;
    mention_count: number;
    badge_count: number;
    last_pin_timestamp?: Date;
    read_state_type: ReadStateType;
    flags: ReadStateFlags;
}
//# sourceMappingURL=ReadState.d.ts.map