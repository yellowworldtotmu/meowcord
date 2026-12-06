import { RaidIncident, User } from "@spacebar/database";
declare const router: import("express-serve-static-core").Router;
export declare const RAID_RULES: string[];
export declare const publicRaidUser: (user: User) => {
    id: string;
    username: string;
    discriminator: string;
    global_name: string | null;
    avatar: string | null;
    created_at: Date;
    suspended_until: Date | null;
    disabled: boolean;
    federated_instance: string | null;
};
export declare function serializeIncidents(incidents: RaidIncident[], sample?: number): Promise<{
    id: string;
    kind: import("@spacebar/database").RaidIncidentKind;
    guild: {
        id: string;
        name: string | null;
        icon: string | null;
    } | null;
    started_at: Date;
    last_event_at: Date;
    ended_at: Date | null;
    live: boolean;
    user_count: number;
    event_count: number;
    deleted_messages: number;
    invite_code: string | null;
    details: Record<string, unknown>;
    actions: import("@spacebar/database").RaidIncidentAction[];
    users: {
        id: string;
        username: string;
        discriminator: string;
        global_name: string | null;
        avatar: string | null;
        created_at: Date;
        suspended_until: Date | null;
        disabled: boolean;
        federated_instance: string | null;
    }[];
}[]>;
export default router;
//# sourceMappingURL=index.d.ts.map