import { Request } from "express";
import { AuditLog, User } from "@spacebar/database";
import { AuditLogEvents } from "@spacebar/schemas";
import { EntityManager } from "typeorm";
export declare const ADMIN_USER_CUSTOMIZATION_ACTION = AuditLogEvents.ADMIN_USER_CUSTOMIZATION;
export declare function adminCustomizationTarget(req: Request, editing?: string): Promise<User>;
export declare function recordAdminCustomization(req: Request, target_id: string, section: string, fields: string[], manager?: EntityManager): Promise<AuditLog>;
//# sourceMappingURL=AdminUserCustomization.d.ts.map