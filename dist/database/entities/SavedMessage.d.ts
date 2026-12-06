import { BaseClass } from "./BaseClass";
import { User } from "./User";
import { Channel } from "./Channel";
import { Message } from "./Message";
export declare class SavedMessage extends BaseClass {
    user_id: string;
    user: User;
    channel_id: string;
    channel: Channel;
    message_id: string;
    message: Message;
    saved_at: Date;
    due_at: Date | null;
    notes: string | null;
}
//# sourceMappingURL=SavedMessage.d.ts.map