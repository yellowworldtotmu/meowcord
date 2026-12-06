import { Badge, User } from "@spacebar/database";
export declare const ADMIN_PANEL_RIGHTS: readonly ["OPERATOR", "MANAGE_USERS", "MANAGE_GUILDS", "VIEW_USERS", "MODERATE_USERS", "VIEW_MODERATION", "SUPPORT_USERS", "MANAGE_STAFF", "VIEW_AUDIT_LOG"];
export declare const STAFF_BADGE_ID = "1";
export declare const hasAdminPanelAccess: (rights: string | bigint | number | null | undefined) => boolean;
export declare function ensureStaffBadge(): Promise<Badge>;
export declare function syncStaffBadge(user: User, hadAccess: boolean): Promise<void>;
//# sourceMappingURL=staffBadge.d.ts.map