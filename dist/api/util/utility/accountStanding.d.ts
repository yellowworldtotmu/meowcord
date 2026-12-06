import { User, UserViolation } from "@spacebar/database";
import { AccountStandingState, Classification } from "@spacebar/schemas";
export declare const isActiveViolation: (violation: UserViolation, now?: Date) => boolean;
/**
 * The standing shown on the user's account standing page: the staff override when set, otherwise suspended for
 * disabled accounts, or one step down per active violation (1 limited, 2 very limited, 3+ at risk).
 */
export declare function automaticAccountStanding(user: Pick<User, "disabled"> & Partial<Pick<User, "suspended_until">>, violations: UserViolation[]): AccountStandingState;
export declare const accountStanding: (user: Pick<User, "disabled" | "account_standing"> & Partial<Pick<User, "suspended_until">>, violations: UserViolation[]) => AccountStandingState;
export declare const getUserViolations: (user_id: string) => Promise<UserViolation[]>;
export declare const VIOLATION_TYPE_LABELS: Record<number, string>;
export declare function toClassification(violation: UserViolation): Classification;
//# sourceMappingURL=accountStanding.d.ts.map