import type { Request, Response } from "express";
import { AuditLogChange, AuditLogEvents } from "@spacebar/schemas";
export declare const STAFF_AUDIT_ACTIONS: AuditLogEvents[];
export declare const STAFF_ROUTE_RIGHTS: Set<string>;
export declare const isAdminPath: (path: string) => boolean;
export declare function routePattern(req: Request): string;
export declare function summarizeBody(body: unknown): AuditLogChange[];
export declare function staffTarget(req: Request): string | undefined;
export declare const areaOf: (pattern: string) => string;
export interface StaffActionInput {
    actor_id: string;
    action: string;
    area: string;
    target_id?: string | null;
    changes?: AuditLogChange[];
    options?: Record<string, string>;
    reason?: string | string[];
    action_type?: AuditLogEvents;
}
export declare function recordStaffAction(input: StaffActionInput): Promise<void>;
export declare function recordStaffRequest(req: Request, extra?: Partial<StaffActionInput>): Promise<void>;
export declare function watchStaffRequest(req: Request, res: Response, right?: unknown): void;
export declare function noteRightsBypass(req: Request, right: string, target_id?: string | null): Promise<void>;
export declare function permitted(check: () => unknown): Promise<boolean>;
//# sourceMappingURL=staffAudit.d.ts.map