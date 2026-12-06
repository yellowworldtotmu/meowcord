import { BaseClass } from "./BaseClass";
import { User } from "./User";
import { Channel } from "./Channel";
export declare enum ScheduledMessageState {
    SCHEDULED = 0,
    ERROR_SCHEDULED_MESSAGES_DISABLED = 1,
    ERROR_USER_NOT_FOUND = 2,
    ERROR_USER_CANNOT_USE_SCHEDULED_MESSAGES = 3,
    ERROR_CHANNEL_NOT_FOUND = 4,
    ERROR_SEND_FAILED = 5
}
export interface ScheduledMessagePayload {
    content?: string;
    flags?: number;
    message_reference?: {
        message_id: string;
        channel_id?: string;
        guild_id?: string;
        type?: number;
        fail_if_not_exists?: boolean;
    };
    allowed_mentions?: {
        parse?: string[];
        users?: string[];
        roles?: string[];
        replied_user?: boolean;
    };
    sticker_ids?: string[];
    poll?: object;
    attachments?: {
        id?: string;
        filename: string;
        uploaded_filename: string;
        description?: string;
        title?: string;
        is_spoiler?: boolean;
        duration_secs?: number;
        waveform?: string;
    }[];
}
export declare class ScheduledMessage extends BaseClass {
    user_id: string;
    user: User;
    channel_id: string;
    channel: Channel;
    send_at: Date;
    payload: ScheduledMessagePayload;
    state: ScheduledMessageState;
    claim_token: string | null;
    claim_until: Date | null;
    message_id: string | null;
}
//# sourceMappingURL=ScheduledMessage.d.ts.map