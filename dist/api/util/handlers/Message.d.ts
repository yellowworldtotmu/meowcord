import { Attachment, Channel, Message, User } from "@spacebar/database";
import { Permissions } from "@spacebar/util";
import { BaseMessageComponents, MessageCreateCloudAttachment } from "@spacebar/schemas";
import { MessageOptionAttachment, MessageOptions } from "@spacebar/util/dtos/MessageOptions";
export declare function assignComponentIds(components: unknown[]): unknown[];
export declare function handleComps(components: BaseMessageComponents[], flags: number): (messageId: string, user: User, channel: Channel) => Promise<void>;
export declare function resolveMessageComponentAttachments(components: unknown, attachments: Attachment[]): void;
export declare function handleMessage(opts: MessageOptions, known?: {
    channel?: Channel;
    permission?: Permissions;
    deferChannelUpdates?: boolean;
    componentsChanged?: boolean;
}): Promise<Message>;
export declare function postHandleMessage(message: Message, permission?: Permissions): Promise<void>;
export declare function syncCrosspostCopies(source: Message, deleted?: boolean): Promise<void>;
export declare function sendMessage(opts: MessageOptions): Promise<Message>;
export declare function processMessageOptionAttachments(source: MessageOptions, destination: Message): Promise<void>;
export declare function isCloudAttachment(attachment: MessageOptionAttachment): attachment is MessageCreateCloudAttachment;
export declare function isInternalCdnAttachment(attachment: MessageOptionAttachment): attachment is import("@spacebar/util/dtos/MessageOptions").InternalCdnAttachment;
export declare function convertCloudAttachmentToAttachment(cloudAttachmentReference: MessageCreateCloudAttachment, destinationChannelId: string, destinationMessageId: string, actorId: string | undefined): Promise<Attachment>;
//# sourceMappingURL=Message.d.ts.map