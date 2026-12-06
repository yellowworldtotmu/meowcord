import { BaseClassWithoutId } from "./BaseClass";
import { Application } from "./Application";
import { User } from "./User";
export declare class ApplicationIdentity extends BaseClassWithoutId {
    application_id: string;
    application: Application;
    user_id: string;
    user: User;
    username?: string | null;
    data: Record<string, string | number>;
    updated_at: Date;
}
//# sourceMappingURL=ApplicationIdentity.d.ts.map