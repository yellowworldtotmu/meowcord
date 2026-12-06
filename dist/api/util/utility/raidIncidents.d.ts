import { RaidIncident, RaidIncidentKind } from "@spacebar/database";
export declare const INCIDENT_IDLE_MS: number;
export declare const incidentLive: (incident: Pick<RaidIncident, "ended_at" | "last_event_at">, now?: number) => boolean;
export declare function recordIncident(opts: {
    guild_id?: string | null;
    kind: RaidIncidentKind;
    user_ids: string[];
    deleted_messages?: number;
    invite_code?: string | null;
    details?: Record<string, unknown>;
}): Promise<RaidIncident>;
export declare function endIncident(incident: RaidIncident, by: string): Promise<void>;
export declare function endOpenIncidents(guild_id: string | null, kind: RaidIncidentKind, by?: string | null): Promise<void>;
//# sourceMappingURL=raidIncidents.d.ts.map