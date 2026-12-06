import { BaseEntity } from "typeorm";
import { BaseClass } from "./BaseClass";
export declare class Recipient extends BaseClass {
    channel_id: string;
    channel: import("./Channel").Channel;
    user_id: string;
    user: import("./User").User;
    closed: boolean;
    message_request_timestamp?: Date | null;
    blocked_user_warning_dismissed: boolean;
}
export declare class FormerRecipient extends BaseEntity {
    channel_id: string;
    user_id: string;
    host_instance: string | null;
    left_at: Date;
}
//# sourceMappingURL=Recipient.d.ts.map