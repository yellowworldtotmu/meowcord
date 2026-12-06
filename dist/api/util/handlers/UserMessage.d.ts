import { Channel, Message } from "@spacebar/database";
import { Permissions } from "@spacebar/util";
import { MessageOptionAttachment } from "@spacebar/util/dtos/MessageOptions";
import { MessageCreateSchema } from "@spacebar/schemas";
export declare function publishUserMessage(opts: {
    channel: Channel;
    user_id: string;
    body: MessageCreateSchema;
    message_id: string;
    attachments: MessageOptionAttachment[];
    permission?: Permissions;
    attachmentHashes?: (string | null)[];
    authorship?: string;
}): Promise<Message>;
//# sourceMappingURL=UserMessage.d.ts.map