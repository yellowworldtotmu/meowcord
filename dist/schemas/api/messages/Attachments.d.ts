import { base64str, float, PartialUser } from "@spacebar/schemas";
export interface PublicAttachment {
    filename: string;
    size: number;
    content_type?: string;
    url: string;
    proxy_url: string;
    description?: string;
    flags?: AttachmentFlags;
    height?: number;
    width?: number;
    content_scan_version?: number;
    placeholder_version?: number;
    placeholder?: string;
    duration_secs?: float;
    waveform?: base64str;
    title?: string;
    clip_created_at?: Date;
    clip_participants?: PartialUser[];
}
export declare enum AttachmentFlags {
    IS_CLIP = 1,
    IS_THUMBNAIL = 2,
    IS_REMIX = 4,
    IS_SPOILER = 8,
    CONTAINS_EXPLICIT_MEDIA = 16,
    IS_ANIMATED = 32,
    CONTAINS_GORE_CONTENT = 64,
    CONTAINS_SELF_HARM_CONTENT = 128
}
//# sourceMappingURL=Attachments.d.ts.map