import { BaseClass } from "./BaseClass";
import { User } from "./User";
import { ConnectedAccountTokenData } from "@spacebar/schemas";
export declare class ConnectedAccount extends BaseClass {
    external_id: string;
    user_id: string;
    user: User;
    friend_sync?: boolean;
    name: string;
    revoked?: boolean;
    show_activity?: number;
    type: string;
    verified?: boolean;
    visibility?: number;
    integrations?: string[];
    metadata_?: any;
    metadata_visibility?: number;
    two_way_link?: boolean;
    token_data?: ConnectedAccountTokenData | null;
    revoke(): Promise<void>;
}
//# sourceMappingURL=ConnectedAccount.d.ts.map