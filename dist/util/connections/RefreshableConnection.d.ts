import { ConnectedAccount } from "../../database/entities";
import { Connection } from "./Connection";
import { ConnectedAccountCommonOAuthTokenResponse } from "@spacebar/schemas";
/**
 * A connection that can refresh its token.
 */
export declare abstract class RefreshableConnection extends Connection {
    refreshEnabled: boolean;
    /**
     * Refreshes the token for a connected account.
     * @param connectedAccount The connected account to refresh
     */
    abstract refreshToken(connectedAccount: ConnectedAccount): Promise<ConnectedAccountCommonOAuthTokenResponse>;
    /**
     * Refreshes the token for a connected account and saves it to the database.
     * @param connectedAccount The connected account to refresh
     */
    refresh(connectedAccount: ConnectedAccount): Promise<ConnectedAccountCommonOAuthTokenResponse>;
}
//# sourceMappingURL=RefreshableConnection.d.ts.map