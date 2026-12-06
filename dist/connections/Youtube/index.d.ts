import { ConnectedAccount } from "@spacebar/database";
import { Connection } from "@spacebar/util";
import { GenericOAuthSettings as YoutubeSettings } from "../GenericOAuthSettings";
import { ConnectedAccountCommonOAuthTokenResponse, ConnectionCallbackSchema } from "@spacebar/schemas";
interface YouTubeConnectionChannelListResult {
    items: {
        snippet: {
            title: string;
            country: string;
            publishedAt: string;
            description: string;
        };
        kind: string;
        etag: string;
        id: string;
    }[];
    kind: string;
    etag: string;
    pageInfo: {
        resultsPerPage: number;
        totalResults: number;
    };
}
export default class YoutubeConnection extends Connection {
    readonly id = "youtube";
    readonly friendlyName = "YouTube";
    readonly setupUrl = "https://console.cloud.google.com/apis/api/youtube.googleapis.com";
    readonly requiredScopes: string[];
    readonly authorizeUrl = "https://accounts.google.com/o/oauth2/v2/auth";
    readonly tokenUrl = "https://oauth2.googleapis.com/token";
    readonly userInfoUrl = "https://www.googleapis.com/youtube/v3/channels?mine=true&part=snippet";
    readonly scopes: string[];
    settings: YoutubeSettings;
    init(): void;
    get isConfigured(): boolean;
    getAuthorizationUrl(userId: string): string;
    getTokenUrl(): string;
    exchangeCode(state: string, code: string): Promise<ConnectedAccountCommonOAuthTokenResponse>;
    getUser(token: string): Promise<YouTubeConnectionChannelListResult>;
    handleCallback(params: ConnectionCallbackSchema): Promise<ConnectedAccount | null>;
}
export {};
//# sourceMappingURL=index.d.ts.map