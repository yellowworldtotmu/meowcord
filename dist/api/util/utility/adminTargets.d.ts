import type { Request } from "express";
import { User } from "@spacebar/database";
import type { StaffRoleSnapshot } from "@spacebar/util";
type RightsValue = string | bigint | number | null | undefined;
type Account = {
    id: string;
    rights: RightsValue;
};
export declare const canActOn: (actor: Account, target: Account, snap?: StaffRoleSnapshot) => boolean;
export declare const isProtectedStaffTarget: (actor: Account, target: Account, snap?: StaffRoleSnapshot) => boolean;
export declare const canAssignRole: (actor: Account, rolePosition: number, snap?: StaffRoleSnapshot) => boolean;
export declare const assertCanActOnUser: (req: Request, user_id: string) => Promise<User>;
export declare const assertCanViewUser: (req: Request, user_id: string) => Promise<User>;
export {};
//# sourceMappingURL=adminTargets.d.ts.map