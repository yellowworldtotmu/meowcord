import { BaseClassWithoutId } from "./BaseClass";
import { Announcement } from "./Announcement";
export declare class AnnouncementMessage extends BaseClassWithoutId {
    message_id: string;
    channel_id: string;
    announcement_id: string;
    message: import("./Message").Message;
    announcement: Announcement;
}
//# sourceMappingURL=AnnouncementMessage.d.ts.map