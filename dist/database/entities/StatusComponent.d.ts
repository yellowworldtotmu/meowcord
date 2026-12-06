import { BaseClass } from "./BaseClass";
export type StatusComponentStatus = "operational" | "degraded_performance" | "partial_outage" | "major_outage" | "under_maintenance";
export declare class StatusComponent extends BaseClass {
    name: string;
    description?: string | null;
    status: StatusComponentStatus;
    position: number;
    updated_at: Date;
}
//# sourceMappingURL=StatusComponent.d.ts.map