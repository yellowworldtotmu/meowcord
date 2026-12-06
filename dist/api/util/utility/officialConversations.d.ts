import { Message } from "@spacebar/database";
export interface OfficialMessagePayload {
    content: string;
    attachments?: {
        name: string;
        filename: string;
        content_type: string;
        size: number;
        key: string;
        iv: string;
    }[];
}
export declare function decryptOfficialMessages(messages: Message[]): Promise<PromiseSettledResult<OfficialMessagePayload>[]>;
export declare function decryptOfficialMessage(messageId: string): Promise<OfficialMessagePayload>;
//# sourceMappingURL=officialConversations.d.ts.map