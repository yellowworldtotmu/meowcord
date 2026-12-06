"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.RefreshableConnection = void 0;
const Connection_1 = require("./Connection");
/**
 * A connection that can refresh its token.
 */
class RefreshableConnection extends Connection_1.Connection {
    refreshEnabled = true;
    /**
     * Refreshes the token for a connected account and saves it to the database.
     * @param connectedAccount The connected account to refresh
     */
    async refresh(connectedAccount) {
        const tokenData = await this.refreshToken(connectedAccount);
        connectedAccount.token_data = { ...tokenData, fetched_at: Date.now() };
        await connectedAccount.save();
        return tokenData;
    }
}
exports.RefreshableConnection = RefreshableConnection;
//# sourceMappingURL=RefreshableConnection.js.map