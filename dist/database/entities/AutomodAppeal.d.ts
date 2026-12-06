import { BaseClass } from "./BaseClass";
export type AutomodAppealRestriction = "suspended" | "held" | "disabled";
export type AutomodAppealStatus = "pending" | "accepted" | "denied";
export declare class AutomodAppeal extends BaseClass {
    created_at: Date;
    user_id: string;
    username?: string | null;
    restriction: AutomodAppealRestriction;
    restriction_key: string;
    action_id?: string | null;
    rule?: string | null;
    reason: string;
    message: string;
    status: AutomodAppealStatus;
    resolved_at?: Date | null;
    resolved_by?: string | null;
}
//# sourceMappingURL=AutomodAppeal.d.ts.map