import type { Request } from "express";
import type { StaffRoleSnapshot } from "@spacebar/util";
export declare const ASSIGNABLE_RIGHTS: bigint;
export declare const staffActor: (req: Request) => {
    id: string;
    rights: bigint;
};
export declare function parseRoleRights(value: string | undefined): bigint;
export declare function assertCanGrantRights(actorRights: bigint, next: bigint, previous?: bigint): void;
export declare function assertBelowActor(actor: {
    id: string;
    rights: bigint;
}, position: number, snap?: StaffRoleSnapshot): void;
//# sourceMappingURL=staffRoleRules.d.ts.map