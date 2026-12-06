"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Connection = void 0;
const tslib_1 = require("tslib");
const node_crypto_1 = tslib_1.__importDefault(require("node:crypto"));
const entities_1 = require("../../database/entities");
const util_1 = require("../util");
/**
 * A connection that can be used to connect to an external service.
 */
class Connection {
    id;
    settings;
    states = new Map();
    /**
     * Returns the redirect_uri for a connection type
     * @returns redirect_uri for this connection
     */
    getRedirectUri() {
        return `${util_1.Config.get().general.frontPage}/connections/${this.id}/callback`;
    }
    /**
     * Gets a user id from state
     * @param state the state to get the user id from
     * @returns the user id associated with the state
     */
    getUserId(state) {
        if (!this.states.has(state))
            throw util_1.DiscordApiErrors.INVALID_OAUTH_STATE;
        return this.states.get(state);
    }
    /**
     * Generates a state
     * @param userId The user id to generate a state for.
     * @returns a new state
     */
    createState(userId) {
        const state = node_crypto_1.default.randomBytes(16).toString("hex");
        this.states.set(state, userId);
        return state;
    }
    /**
     * Takes a state and checks if it is valid, and deletes it.
     * @param state The state to check.
     */
    validateState(state) {
        if (!this.states.has(state))
            throw util_1.DiscordApiErrors.INVALID_OAUTH_STATE;
        this.states.delete(state);
    }
    /**
     * Creates a Connected Account in the database.
     * @param data connected account data
     * @returns the new connected account
     */
    async createConnection(data) {
        const ca = entities_1.ConnectedAccount.create({ ...data });
        await ca.save();
        return ca;
    }
    /**
     * Checks if a user has an exist connected account for the given extenal id.
     * @param userId the user id
     * @param externalId the connection id to find
     * @returns
     */
    async hasConnection(userId, externalId) {
        const existing = await entities_1.ConnectedAccount.findOne({
            where: {
                user_id: userId,
                external_id: externalId,
            },
        });
        return !!existing;
    }
}
exports.Connection = Connection;
//# sourceMappingURL=Connection.js.map