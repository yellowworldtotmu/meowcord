import { ConnectedAccount } from "../../database/entities";
export declare class ConnectedAccountDTO {
    id: string;
    user_id: string;
    access_token?: string;
    friend_sync?: boolean;
    name: string;
    revoked?: boolean;
    show_activity?: number;
    type: string;
    verified?: boolean;
    visibility?: number;
    integrations?: string[];
    metadata_?: unknown;
    metadata_visibility?: number;
    two_way_link?: boolean;
    constructor(connectedAccount: ConnectedAccount, with_token?: boolean);
}
//# sourceMappingURL=ConnectedAccountDTO.d.ts.map