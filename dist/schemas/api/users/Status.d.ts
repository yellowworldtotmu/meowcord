export declare enum PublicStatusOrder {
    online = 0,
    idle = 1,
    dnd = 2,
    offline = 3
}
export declare enum InternalStatusOrder {
    online = 0,
    idle = 1,
    dnd = 2,
    invisible = 3,
    offline = 4,
    unknown = 5
}
export type PublicStatus = keyof typeof PublicStatusOrder;
export type PrivateStatus = PublicStatus | "invisible";
export type SetPrivateStatus = PrivateStatus | "unknown";
export type Status = "idle" | "dnd" | "online" | "offline" | "invisible" | "unknown";
export interface ClientStatus {
    desktop?: string;
    mobile?: string;
    web?: string;
    embedded?: string;
    vr?: string;
}
//# sourceMappingURL=Status.d.ts.map