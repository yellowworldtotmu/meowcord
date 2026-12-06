import { ConnectedAccount } from "../../database/entities";
import { ConnectedAccountSchema, ConnectionCallbackSchema } from "@spacebar/schemas";
/**
 * A connection that can be used to connect to an external service.
 */
export declare abstract class Connection {
    id: string;
    settings: {
        enabled: boolean;
    };
    states: Map<string, string>;
    abstract readonly friendlyName: string;
    abstract readonly setupUrl: string;
    abstract readonly requiredScopes: string[];
    abstract init(): void;
    /**
     * Returns whether a connection has all the required settings
     */
    abstract get isConfigured(): boolean;
    /**
     * Generates an authorization url for the connection.
     * @param userId the user id to generate the url for
     * @returns the authorization url
     */
    abstract getAuthorizationUrl(userId: string): string;
    /**
     * Returns the redirect_uri for a connection type
     * @returns redirect_uri for this connection
     */
    getRedirectUri(): string;
    /**
     * Processes the callback
     * @param params Callback arguments
     */
    abstract handleCallback(params: ConnectionCallbackSchema): Promise<ConnectedAccount | null>;
    /**
     * Gets a user id from state
     * @param state the state to get the user id from
     * @returns the user id associated with the state
     */
    getUserId(state: string): string;
    /**
     * Generates a state
     * @param userId The user id to generate a state for.
     * @returns a new state
     */
    createState(userId: string): string;
    /**
     * Takes a state and checks if it is valid, and deletes it.
     * @param state The state to check.
     */
    validateState(state: string): void;
    /**
     * Creates a Connected Account in the database.
     * @param data connected account data
     * @returns the new connected account
     */
    createConnection(data: ConnectedAccountSchema): Promise<ConnectedAccount>;
    /**
     * Checks if a user has an exist connected account for the given extenal id.
     * @param userId the user id
     * @param externalId the connection id to find
     * @returns
     */
    hasConnection(userId: string, externalId: string): Promise<boolean>;
}
//# sourceMappingURL=Connection.d.ts.map