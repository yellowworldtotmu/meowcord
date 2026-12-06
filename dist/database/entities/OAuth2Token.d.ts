import { BaseClass } from "./BaseClass";
import { User } from "./User";
import { Application } from "./Application";
import { ApplicationAuthorization } from "./ApplicationAuthorization";
export declare class OAuth2Token extends BaseClass {
    user_id: string;
    user: User;
    application_id: string;
    application: Application;
    authorization_id?: string;
    authorization?: ApplicationAuthorization;
    scopes: string[];
    access_token_hash: string;
    refresh_token_hash: string | null;
    code_hash: string | null;
    expires_at: Date;
    created_at: Date;
}
//# sourceMappingURL=OAuth2Token.d.ts.map