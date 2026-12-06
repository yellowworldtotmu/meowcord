import { AnnouncementDelivery } from "@spacebar/database";
export declare const ANNOUNCEMENT_MAX_BYTES: number;
export declare function writeAnnouncementSpool(id: string, files: Express.Multer.File[]): Promise<void>;
export declare const removeAnnouncementSpool: (id: string) => Promise<void>;
export declare function announcementCounts(ids: string[]): Promise<Record<string, {
    queued: number;
    delivering: number;
    delivered: number;
    failed: number;
}>>;
export declare function deliverAnnouncement(delivery: AnnouncementDelivery): Promise<void>;
export declare function runAnnouncementDeliveries(): Promise<void>;
export declare function startAnnouncementDeliveryWorker(): void;
//# sourceMappingURL=announcementDelivery.d.ts.map