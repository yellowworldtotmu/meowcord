import { FederationDelivery } from "@spacebar/database";
import { Event } from "@spacebar/util";
type Raw = Record<string, unknown>;
type Payload = Omit<Event, "created_at">;
export interface WireEvent {
    id?: string;
    event: string;
    data: unknown;
    guild_id?: string;
    channel_id?: string;
    recipients: string[];
}
export declare const invalidateFederationCaches: (guild_id?: string) => void;
export declare function retargetQueue(from: string, to: string, moved: number): void;
export declare const deliveryQueues: () => {
    [k: string]: {
        queued: number;
        failures: number;
        failing_since: number | null;
    };
};
export declare function recordDelivery(instance: string, patch: Partial<FederationDelivery> & {
    deliveredDelta?: number;
    droppedDelta?: number;
}): Promise<void>;
export declare const deliverOnSchedule: () => void;
export declare function sharePresence(instance: string, user_ids: string[]): Promise<void>;
export declare function announcePrivateChannel(channel_id: string): Promise<void>;
export declare function forwardEvent(payload: Payload): Promise<void> | undefined;
export declare function presentIn(recipients: string[], scope: {
    guild_id?: string | null;
    channel_id?: string | null;
}): Promise<string[]>;
export declare function admissibleRecipients(sender: string, channel_id: string | null, candidates: string[]): Promise<string[] | null>;
export declare function handleInbox(sender: string, body: Raw): Promise<{
    applied: number;
}>;
export declare function refreshPresences(now?: number): Promise<number>;
export declare const pruneReceivedEvents: () => Promise<void | import("typeorm").DeleteResult>;
export declare function deliverQueuedEvents(until?: number): Promise<number>;
export declare function startFederationDelivery(): void;
export {};
//# sourceMappingURL=federationEvents.d.ts.map