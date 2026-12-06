import { WebSocket, Payload } from "@spacebar/gateway";
type MemberListItem = {
    group: {
        id: string;
        count: number;
    };
} | {
    member: Record<string, unknown>;
};
type ListEntry = {
    key: string;
    compare: string;
    item: MemberListItem;
};
type Staleness = "presence" | "members";
export declare function buildMemberList(guild_id: string, channel_id: string): Promise<{
    id: string;
    guild_id: string;
    member_count: number;
    online_count: number;
    groups: {
        id: string;
        count: number;
    }[];
    entries: ListEntry[];
    items: MemberListItem[];
}>;
export declare function markMemberListsStale(guild_id: string, staleness: Staleness): void;
export declare function resubscribeMemberLists(socket: WebSocket): void;
export declare function resyncMemberList(socket: WebSocket, guild_id: string): Promise<undefined>;
export declare function onLazyRequest(this: WebSocket, { d }: Payload): Promise<void>;
export {};
//# sourceMappingURL=LazyRequest.d.ts.map