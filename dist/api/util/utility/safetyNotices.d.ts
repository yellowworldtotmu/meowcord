import { UserViolation } from "@spacebar/database";
import { AccountStandingState, AdminViolationCreateSchema } from "@spacebar/schemas";
/** "You broke <instance>'s community guidelines" with a Learn more that opens the violation. */
export declare const notifyViolation: (violation: UserViolation) => Promise<unknown>;
/** Tells the user when their standing gets worse (limited, very limited, at risk or suspended). */
export declare function notifyStandingDrop(user_id: string, before: AccountStandingState, after: AccountStandingState, latestViolationId?: string): Promise<void>;
export declare function currentStanding(user_id: string): Promise<AccountStandingState>;
/** Records the user's appeal and sends every staff member a review to vote on. */
export declare function requestAppeal(violation: UserViolation, signal: number | null, userInput: string | null): Promise<void>;
/**
 * Decides a pending appeal: approved overturns the violation (it stops counting), rejected upholds it. The user is
 * told through the official account and every staff review is marked with the outcome. False if nothing was pending.
 */
export declare function resolveAppeal(violation: UserViolation, approved: boolean, staffId: string): Promise<boolean>;
/** Called for every reaction: a staff ✅ or ❌ on an appeal review decides that appeal. */
export declare function handleAppealVote(message_id: string, voterId: string, emoji: string): Promise<void>;
export declare const PERMANENT_VIOLATION_EXPIRY: Date;
export declare function issueViolation(user_id: string, body: AdminViolationCreateSchema, issued_by: string, flagged_content?: unknown[]): Promise<UserViolation>;
//# sourceMappingURL=safetyNotices.d.ts.map