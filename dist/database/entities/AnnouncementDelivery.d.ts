import { BaseClassWithoutId } from "./BaseClass";
import { Announcement } from "./Announcement";
import { User } from "./User";
export declare class AnnouncementDelivery extends BaseClassWithoutId {
    announcement_id: string;
    user_id: string;
    announcement: Announcement;
    user: User;
    status: "queued" | "delivering" | "delivered" | "failed";
    attempts: number;
    next_retry_at: Date;
    last_error: string | null;
    lease_token: string | null;
    message_id: string | null;
}
//# sourceMappingURL=AnnouncementDelivery.d.ts.map