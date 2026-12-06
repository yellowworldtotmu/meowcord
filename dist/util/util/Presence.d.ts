import { Session } from "@spacebar/database";
import { Activity, PresenceUpdateEvent } from "@spacebar/util";
import { ClientStatus, PublicStatus, PublicUser } from "@spacebar/schemas";
export declare function getMostRelevantSession(sessions: Session[]): Session;
export declare function distributePresenceUpdate(userId: string, data: PresenceUpdateEvent): Promise<void>;
export declare const PRESENCE_STALE_AFTER_MS: number;
export type PresenceSession = Pick<Session, "user_id" | "status" | "activities" | "client_status" | "client_info" | "last_seen">;
export interface AggregatedPresence {
    status: PublicStatus;
    activities: Activity[];
    client_status: ClientStatus;
    processed_at_timestamp: number;
}
declare const ClientPlatforms: readonly ["desktop", "mobile", "web", "embedded", "vr"];
export type ClientPlatform = (typeof ClientPlatforms)[number];
export declare function getClientPlatform(properties?: {
    browser?: string;
    $browser?: string;
    os?: string;
    $os?: string;
}): ClientPlatform;
export declare function sanitizeActivities(activities: unknown, previous?: Activity[]): Activity[];
export declare function isSessionConnected(session: PresenceSession, now?: number): boolean;
export declare function aggregatePresence(sessions: PresenceSession[]): AggregatedPresence;
export declare function getUserPresences(userIds: string[]): Promise<Map<string, AggregatedPresence>>;
export declare function getUserPresence(userId: string): Promise<AggregatedPresence>;
export declare function getConnectedSessions(userId: string): Promise<Session[]>;
export declare function emitSessionsReplace(userId: string): Promise<Session[]>;
export declare function broadcastPresence(userId: string, user?: PublicUser): Promise<AggregatedPresence>;
export declare function broadcastUserUpdate(userId: string, pride_badges?: readonly string[]): Promise<void>;
export {};
//# sourceMappingURL=Presence.d.ts.map