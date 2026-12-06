import { Rights } from "./Rights";
export interface StaffRoleInfo {
    id: string;
    name: string;
    color: number | null;
    rights: bigint;
    position: number;
    show_badge: boolean;
}
export interface StaffRoleSnapshot {
    roles: Map<string, StaffRoleInfo>;
    members: Map<string, string[]>;
}
export declare const STAFF_ROLES_CACHE_MS = 10000;
export declare const OPERATOR_LEVEL: number;
export declare const UNRANKED_STAFF_LEVEL: number;
export declare const NON_STAFF_LEVEL = -1;
export declare const STAFF_RIGHTS: readonly ["OPERATOR", "MANAGE_USERS", "MANAGE_GUILDS", "MANAGE_MESSAGES", "BYPASS_RATE_LIMITS", "SEND_BACKDATED_EVENTS", "CREATE_REGISTRATION_TOKENS", "VIEW_USERS", "MODERATE_USERS", "VIEW_MODERATION", "SUPPORT_USERS", "MANAGE_STAFF", "VIEW_AUDIT_LOG"];
export declare const staffRoleSnapshot: () => StaffRoleSnapshot;
export declare function setStaffRoleSnapshot(next: StaffRoleSnapshot): void;
export declare function invalidateStaffRoles(): void;
export declare function loadStaffRoles(force?: boolean): Promise<StaffRoleSnapshot>;
export declare const rolesOf: (user_id: string, snap?: StaffRoleSnapshot) => StaffRoleInfo[];
export declare const roleRightsOf: (user_id: string, snap?: StaffRoleSnapshot) => bigint;
export declare const effectiveRightsSync: (user_id: string, rights: string | bigint | number | null | undefined, snap?: StaffRoleSnapshot) => Rights;
export declare function effectiveRights(user_id: string, rights: string | bigint | number | null | undefined): Promise<Rights>;
export declare const hasRawStaffRights: (rights: string | bigint | number | null | undefined) => boolean;
export declare function staffLevel(user: {
    id: string;
    rights: string | bigint | number | null | undefined;
}, snap?: StaffRoleSnapshot): number;
export declare function actorLevel(user: {
    id: string;
    rights: string | bigint | number | null | undefined;
}, snap?: StaffRoleSnapshot): number;
export declare const isStaffAccount: (user: {
    id: string;
    rights: string | bigint | number | null | undefined;
}, snap?: StaffRoleSnapshot) => boolean;
export declare const staffBadgeRole: (user_id: string, snap?: StaffRoleSnapshot) => StaffRoleInfo | null;
//# sourceMappingURL=StaffRoles.d.ts.map