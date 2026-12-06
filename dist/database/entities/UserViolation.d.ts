import { BaseClass } from "./BaseClass";
import { User } from "./User";
export interface UserViolationAction {
    action_type: number;
    descriptions: string[];
}
export declare class UserViolation extends BaseClass {
    user_id: string;
    user: User;
    classification_type: number;
    description: string;
    actions: UserViolationAction[];
    flagged_content: unknown[];
    issued_by?: string | null;
    created_at: Date;
    expires_at: Date;
    appeal_status?: number | null;
    appealed_at?: Date | null;
    appeal_signal?: number | null;
    appeal_user_input?: string | null;
    appeal_review_messages: {
        channel_id: string;
        message_id: string;
    }[];
    appeal_resolved_by?: string | null;
}
//# sourceMappingURL=UserViolation.d.ts.map