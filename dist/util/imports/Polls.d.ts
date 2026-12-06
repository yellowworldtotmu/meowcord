import { Snowflake } from "@spacebar/util";
interface PendingPoll {
    expiry: number;
    position: number;
}
export declare const pendingPolls: Map<Snowflake, PendingPoll>;
export {};
//# sourceMappingURL=Polls.d.ts.map