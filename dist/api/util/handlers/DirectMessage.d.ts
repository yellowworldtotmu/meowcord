import { Channel } from "@spacebar/database";
export declare function assertCanSendDirectMessage(channel: Channel, senderId: string): Promise<string[]>;
export declare function reopenDirectMessage(channel: Channel, senderId: string, { neverMessageRequest, last_message_id }?: {
    neverMessageRequest?: boolean;
    last_message_id?: string | null;
}): Promise<void>;
//# sourceMappingURL=DirectMessage.d.ts.map