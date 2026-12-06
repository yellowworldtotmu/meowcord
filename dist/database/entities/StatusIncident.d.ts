import { BaseClass } from "./BaseClass";
export type StatusIncidentImpact = "none" | "minor" | "major" | "critical" | "maintenance";
export type StatusIncidentState = "investigating" | "identified" | "monitoring" | "resolved" | "scheduled" | "in_progress" | "verifying" | "completed";
export declare const RESOLVED_INCIDENT_STATES: StatusIncidentState[];
export interface StatusIncidentUpdate {
    id: string;
    status: StatusIncidentState;
    body: string;
    created_at: string;
}
export declare class StatusIncident extends BaseClass {
    name: string;
    impact: StatusIncidentImpact;
    status: StatusIncidentState;
    updates: StatusIncidentUpdate[];
    component_ids: string[];
    scheduled_for?: Date | null;
    scheduled_until?: Date | null;
    created_at: Date;
    updated_at: Date;
    resolved_at?: Date | null;
    get is_maintenance(): boolean;
}
//# sourceMappingURL=StatusIncident.d.ts.map