export type QuotaKind = "objects" | "shadows" | "guilds" | "inboxEvents";
export declare const quotaLimit: (kind: QuotaKind) => number;
export declare const newObjectsPerRequest: () => number;
export declare function quotaCount(kind: QuotaKind, instance: string): Promise<number>;
export declare const quotaAdded: (kind: QuotaKind, instance: string, amount?: number) => void;
export declare const forgetQuotaCounts: () => void;
export declare function assertQuota(kind: QuotaKind, instance: string, adding?: number): Promise<void>;
export declare function trimInboxEvents(sender: string): Promise<void>;
export declare function federationUsage(): Promise<{
    limits: {
        objects: number | null;
        shadows: number | null;
        guilds: number | null;
        inbox_events: number | null;
        outbox_events: number;
        new_objects_per_request: number;
    };
    instances: {
        instance: string;
    }[];
}>;
//# sourceMappingURL=federationQuota.d.ts.map