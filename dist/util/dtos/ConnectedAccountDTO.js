"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ConnectedAccountDTO = void 0;
class ConnectedAccountDTO {
    id;
    user_id;
    access_token;
    friend_sync;
    name;
    revoked;
    show_activity;
    type;
    verified;
    visibility;
    integrations;
    metadata_;
    metadata_visibility;
    two_way_link;
    constructor(connectedAccount, with_token = false) {
        this.id = connectedAccount.external_id;
        this.user_id = connectedAccount.user_id;
        this.access_token = connectedAccount.token_data && with_token ? connectedAccount.token_data.access_token : undefined;
        this.friend_sync = connectedAccount.friend_sync;
        this.name = connectedAccount.name;
        this.revoked = connectedAccount.revoked;
        this.show_activity = connectedAccount.show_activity;
        this.type = connectedAccount.type;
        this.verified = connectedAccount.verified;
        this.visibility = +(connectedAccount.visibility || false);
        this.integrations = connectedAccount.integrations;
        this.metadata_ = connectedAccount.metadata_;
        this.metadata_visibility = +(connectedAccount.metadata_visibility || false);
        this.two_way_link = connectedAccount.two_way_link;
    }
}
exports.ConnectedAccountDTO = ConnectedAccountDTO;
//# sourceMappingURL=ConnectedAccountDTO.js.map