import { BaseClassWithoutId } from "./BaseClass";
import { Application } from "./Application";
import { User } from "./User";
export declare enum ApplicationTesterState {
    INVITED = 1,
    ACCEPTED = 2
}
export declare class ApplicationTester extends BaseClassWithoutId {
    application_id: string;
    application: Application;
    user_id: string;
    user: User;
    state: ApplicationTesterState;
    created_at: Date;
}
//# sourceMappingURL=ApplicationTester.d.ts.map