import { NewUrlUserSignatureData } from "@spacebar/util/Signing";
import { AttachmentFlags, PublicAttachment } from "@spacebar/schemas/api/messages/Attachments";
import { BaseClass } from "./BaseClass";
export declare class Attachment extends BaseClass {
    filename: string;
    size: number;
    height?: number;
    width?: number;
    content_type?: string;
    message_id: string;
    channel_id: string;
    message: import("./Message").Message;
    channel: import("./Channel").Channel;
    description?: string;
    flags?: AttachmentFlags;
    content_scan_version?: number;
    placeholder_version?: number;
    placeholder?: string;
    duration_secs?: number;
    waveform?: string;
    title?: string;
    clip_created_at?: Date;
    toJSON(): PublicAttachment;
    signUrls(data: NewUrlUserSignatureData): PublicAttachment;
}
//# sourceMappingURL=Attachment.d.ts.map