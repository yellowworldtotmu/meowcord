import type { ScheduledMessage } from "@spacebar/database";
export declare const SCHEDULED_MESSAGE_LEASE_MS = 300000;
type Query = (sql: string, parameters: unknown[]) => Promise<unknown>;
export declare function dispatchClaimedScheduledMessage(query: Query, id: string, send: (message: ScheduledMessage) => Promise<number | null>, onlyDue?: boolean, messageId?: string): Promise<boolean>;
export {};
//# sourceMappingURL=ScheduledMessageDispatch.d.ts.map