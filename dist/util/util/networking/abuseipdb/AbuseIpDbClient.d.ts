import { AbuseIpDbBlacklistResponse, AbuseIpDbCheckResponse } from "./AbuseIpDbSampleResponses";
export declare class AbuseIpDbClient {
    private static ipCheckCache;
    private static blacklistCache;
    static checkIpAddress(ip: string): Promise<AbuseIpDbCheckResponse | null>;
    static getBlacklist(): Promise<AbuseIpDbBlacklistResponse | null>;
    static isIpBlacklisted(ip: string): Promise<boolean>;
}
//# sourceMappingURL=AbuseIpDbClient.d.ts.map