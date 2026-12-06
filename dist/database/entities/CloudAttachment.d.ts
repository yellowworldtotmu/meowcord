import { BaseClass } from "./BaseClass";
import { User } from "./User";
import { Channel } from "./Channel";
export declare class CloudAttachment extends BaseClass {
    userId: string;
    user?: User;
    channelId?: string;
    channel?: Channel;
    uploadFilename: string;
    userAttachmentId?: string;
    userFilename: string;
    userFileSize?: number;
    userOriginalContentType?: string;
    userIsClip?: boolean;
    size?: number;
    height?: number;
    width?: number;
    contentType?: string;
    contentHash?: string | null;
}
//# sourceMappingURL=CloudAttachment.d.ts.map