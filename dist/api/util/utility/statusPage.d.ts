import { StatusComponent, StatusComponentStatus, StatusIncident } from "@spacebar/database";
declare const IMPACT_SEVERITY: {
    readonly none: 0;
    readonly maintenance: 1;
    readonly minor: 2;
    readonly major: 3;
    readonly critical: 4;
};
type Indicator = keyof typeof IMPACT_SEVERITY;
export declare function serializeComponent(component: StatusComponent): {
    id: string;
    name: string;
    description: string | null;
    status: StatusComponentStatus;
    position: number;
    updated_at: Date;
};
export declare function serializeIncident(incident: StatusIncident, components: StatusComponent[]): {
    id: string;
    name: string;
    status: import("@spacebar/database").StatusIncidentState;
    impact: import("@spacebar/database").StatusIncidentImpact;
    created_at: Date;
    updated_at: Date;
    resolved_at: Date | null;
    scheduled_for: Date | null;
    scheduled_until: Date | null;
    components: {
        id: string;
        name: string;
        description: string | null;
        status: StatusComponentStatus;
        position: number;
        updated_at: Date;
    }[];
    incident_updates: import("@spacebar/database").StatusIncidentUpdate[];
};
export declare function getStatusSummary(): Promise<{
    page: {
        id: string;
        name: string;
        url: string | null;
        updated_at: Date;
    };
    status: {
        indicator: "none";
        description: string;
    };
    components: {
        id: string;
        name: string;
        description: string | null;
        status: StatusComponentStatus;
        position: number;
        updated_at: Date;
        uptime: number;
        uptime_days: {
            date: string;
            indicator: Indicator | null;
        }[];
    }[];
    incidents: {
        id: string;
        name: string;
        status: import("@spacebar/database").StatusIncidentState;
        impact: import("@spacebar/database").StatusIncidentImpact;
        created_at: Date;
        updated_at: Date;
        resolved_at: Date | null;
        scheduled_for: Date | null;
        scheduled_until: Date | null;
        components: {
            id: string;
            name: string;
            description: string | null;
            status: StatusComponentStatus;
            position: number;
            updated_at: Date;
        }[];
        incident_updates: import("@spacebar/database").StatusIncidentUpdate[];
    }[];
    scheduled_maintenances: {
        id: string;
        name: string;
        status: import("@spacebar/database").StatusIncidentState;
        impact: import("@spacebar/database").StatusIncidentImpact;
        created_at: Date;
        updated_at: Date;
        resolved_at: Date | null;
        scheduled_for: Date | null;
        scheduled_until: Date | null;
        components: {
            id: string;
            name: string;
            description: string | null;
            status: StatusComponentStatus;
            position: number;
            updated_at: Date;
        }[];
        incident_updates: import("@spacebar/database").StatusIncidentUpdate[];
    }[];
    history: {
        id: string;
        name: string;
        status: import("@spacebar/database").StatusIncidentState;
        impact: import("@spacebar/database").StatusIncidentImpact;
        created_at: Date;
        updated_at: Date;
        resolved_at: Date | null;
        scheduled_for: Date | null;
        scheduled_until: Date | null;
        components: {
            id: string;
            name: string;
            description: string | null;
            status: StatusComponentStatus;
            position: number;
            updated_at: Date;
        }[];
        incident_updates: import("@spacebar/database").StatusIncidentUpdate[];
    }[];
}>;
export declare function setComponentsStatus(ids: string[], status: StatusComponentStatus): Promise<void>;
export declare function releaseComponents(incident: StatusIncident): Promise<void>;
export {};
//# sourceMappingURL=statusPage.d.ts.map