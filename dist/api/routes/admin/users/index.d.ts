import { Request } from "express";
import { User } from "@spacebar/database";
import { AdminUserTag } from "@spacebar/schemas";
declare const router: import("express-serve-static-core").Router;
export declare const ADMIN_USER_COLUMNS: readonly ["id", "username", "discriminator", "global_name", "avatar", "email", "created_at", "disabled", "deleted", "verified", "premium_type", "rights", "bot", "flags", "public_flags", "badge_ids", "hide_premium_badge", "account_standing", "suspended_until", "join_status", "join_reason", "federated_instance"];
export declare const pickAdminUser: (user: User) => {
    tag: AdminUserTag;
};
export declare const assertCanManage: (req: Request, target: Pick<User, "id" | "rights">) => void;
export declare const assertCanTakeOver: (req: Request, target: Pick<User, "id" | "rights">) => Promise<void>;
export declare const userTag: (user: Pick<User, "public_flags">) => AdminUserTag;
export declare const applyUserTag: (user: User, tag: AdminUserTag) => void;
export declare const scalarQuery: (value: unknown, name: string, fallback: string) => string;
export declare const paginationQuery: (value: unknown, name: string, fallback: number) => number;
export declare const parseUserHandle: (q: string) => {
    text: string;
    discriminator: string;
} | {
    text: string;
    discriminator: undefined;
};
export declare const userSearchQuery: (req: Request) => import("typeorm").SelectQueryBuilder<User>;
export default router;
//# sourceMappingURL=index.d.ts.map