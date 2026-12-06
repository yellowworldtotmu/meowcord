import { BaseEntity } from "typeorm";
import { Message } from "./Message";
import { User } from "./User";
export declare class MentionDismissal extends BaseEntity {
    user_id: string;
    message_id: string;
    user: User;
    message: Message;
}
//# sourceMappingURL=MentionDismissal.d.ts.map