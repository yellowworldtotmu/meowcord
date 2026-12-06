import { BaseClass } from "./BaseClass";
import { User } from "./User";
import { Application } from "./Application";
export declare class ApplicationAuthorization extends BaseClass {
    user_id: string;
    user: User;
    application_id: string;
    application: Application;
    scopes: string[];
    integration_type: number;
    created_at: Date;
}
//# sourceMappingURL=ApplicationAuthorization.d.ts.map