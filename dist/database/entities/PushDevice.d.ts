import { BaseClass } from "./BaseClass";
import { Session } from "./Session";
import { User } from "./User";
export interface WebPushKeys {
    p256dh: string;
    auth: string;
}
export declare class PushDevice extends BaseClass {
    user_id: string;
    user: User;
    session_id: string | null;
    session: Session;
    provider: string;
    token: string;
    keys: WebPushKeys | null;
    voip_provider: string | null;
    voip_token: string | null;
    created_at: Date;
}
//# sourceMappingURL=PushDevice.d.ts.map