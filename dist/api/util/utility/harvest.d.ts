import { HarvestRecord } from "@spacebar/database";
export declare const HARVEST_STALE_MS: number;
export declare const HARVEST_BACKENDS: string[];
export declare enum HarvestStatus {
    QUEUED = 0,
    RUNNING = 1,
    FAILED = 2,
    COMPLETED = 3
}
export type Harvest = HarvestRecord;
export declare const harvestPath: (user_id: string, harvest_id: string) => string;
export declare function downloadUrl(user_id: string, harvest_id: string): string;
export declare function getHarvest(user_id: string): Promise<HarvestRecord | null>;
export declare function createHarvest(user_id: string, requested: unknown): Promise<HarvestRecord | null>;
//# sourceMappingURL=harvest.d.ts.map