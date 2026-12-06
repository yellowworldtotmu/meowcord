import { ScheduledMessage, ScheduledMessagePayload, ScheduledMessageState, User } from "@spacebar/database";
import { MessageType } from "@spacebar/schemas";
export declare const SCHEDULED_MESSAGE_MIN_DELAY_MS = 600000;
export declare const SCHEDULED_MESSAGE_MAX_DELAY_MS = 691200000;
export declare function validateScheduledSendAt(raw: unknown): Date;
export declare function validateScheduledContent(payload: ScheduledMessagePayload): void;
export declare function scheduledMessageJSON(scheduled: ScheduledMessage, author: User, guild_id?: string | null): {
    user_id: string;
    scheduled_message_id: string;
    send_at_timestamp: string;
    state: ScheduledMessageState;
    create_args: {
        channel_id: string;
        content: string;
        type: MessageType;
        flags: number;
        message_reference: {
            message_id: string;
            channel_id?: string;
            guild_id?: string;
            type?: number;
            fail_if_not_exists?: boolean;
        } | null;
    };
    attachment_uploads: {
        filename: string;
        uploaded_filename: string;
        description: string | undefined;
        title: string | undefined;
    }[];
    message_preview: {
        id: string;
        channel_id: string;
        guild_id: string | undefined;
        author: import("@spacebar/schemas").PublicUser;
        content: string;
        type: MessageType;
        flags: number;
        timestamp: string;
        edited_timestamp: null;
        tts: boolean;
        pinned: boolean;
        mention_everyone: boolean;
        mentions: never[];
        mention_roles: never[];
        attachments: {
            id: string;
            filename: string;
            size: number;
            url: string;
            proxy_url: string;
            description: string | undefined;
        }[];
        embeds: never[];
        components: never[];
        sticker_items: never[];
        message_reference: {
            message_id: string;
            channel_id?: string;
            guild_id?: string;
            type?: number;
            fail_if_not_exists?: boolean;
        } | undefined;
        poll: object | undefined;
    };
};
export declare function sendScheduledMessage(scheduled: ScheduledMessage): Promise<ScheduledMessageState.ERROR_USER_NOT_FOUND | ScheduledMessageState.ERROR_USER_CANNOT_USE_SCHEDULED_MESSAGES | ScheduledMessageState.ERROR_CHANNEL_NOT_FOUND | ScheduledMessageState.ERROR_SEND_FAILED | null>;
export declare function dispatchScheduledMessage(scheduled: ScheduledMessage, onlyDue?: boolean): Promise<boolean>;
export declare function sendDueScheduledMessages(until?: number): Promise<void>;
export declare function startScheduledMessageSender(): NodeJS.Timeout | undefined;
//# sourceMappingURL=ScheduledMessages.d.ts.map