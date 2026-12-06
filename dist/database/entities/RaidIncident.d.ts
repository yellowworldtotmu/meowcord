import { BaseClass } from "./BaseClass";
export type RaidIncidentKind = "everyone_spam" | "mention_spam" | "flood" | "duplicate" | "link_spam" | "new_account_burst" | "join_raid" | "mention_raid" | "dm_raid" | "duplicate_attachment" | "dm_spam" | "scam_link";
export interface RaidIncidentAction {
    action: string;
    by: string;
    at: string;
    processed: number;
    skipped: number;
    messages_deleted?: number;
    ips_banned?: number;
}
export declare class RaidIncident extends BaseClass {
    guild_id?: string | null;
    kind: RaidIncidentKind;
    started_at: Date;
    last_event_at: Date;
    ended_at?: Date | null;
    ended_by?: string | null;
    user_ids: string[];
    event_count: number;
    deleted_messages: number;
    invite_code?: string | null;
    details: Record<string, unknown>;
    actions: RaidIncidentAction[];
}
//# sourceMappingURL=RaidIncident.d.ts.map