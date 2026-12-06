import { StaffRole } from "@spacebar/database";
declare const router: import("express-serve-static-core").Router;
export declare const MAX_STAFF_ROLES = 50;
export declare const serializeStaffRole: (role: StaffRole) => {
    id: string;
    name: string;
    color: number | null;
    rights: string;
    position: number;
    show_badge: boolean;
    created_at: Date;
};
export declare function listStaffRoles(): Promise<{
    id: string;
    name: string;
    color: number | null;
    rights: string;
    position: number;
    show_badge: boolean;
    created_at: Date;
    members: {
        id: string;
        username: string | null;
        discriminator: string | null;
        global_name: string | null;
        avatar: string | null;
        operator: boolean;
        assigned_by: string | null;
        assigned_at: Date;
    }[];
}[]>;
export declare function refreshStaffRoles(): Promise<import("@spacebar/util").StaffRoleSnapshot>;
export default router;
//# sourceMappingURL=index.d.ts.map