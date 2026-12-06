"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AbuseIpDbClient = void 0;
const extensions_1 = require("@spacebar/extensions");
const util_1 = require("@spacebar/util");
class AbuseIpDbClient {
    static ipCheckCache = new Map();
    static blacklistCache = null;
    static async checkIpAddress(ip) {
        if (!util_1.Config.get().externalRequests.thirdParty)
            return null;
        const { abuseIpDbApiKey } = util_1.Config.get().security;
        if (!abuseIpDbApiKey)
            return null;
        if ((this.ipCheckCache.get(ip)?.expires ?? 0) > Date.now())
            return this.ipCheckCache.get(ip).data;
        const response = await fetch(`https://api.abuseipdb.com/api/v2/check?ipAddress=${encodeURIComponent(ip)}`, {
            headers: { Key: abuseIpDbApiKey, Accept: "application/json" },
            signal: AbortSignal.timeout(10_000),
        });
        if (!response.ok)
            return null;
        const resp = (await response.json());
        this.ipCheckCache.set(ip, {
            data: resp,
            expires: new extensions_1.DateBuilder().addHours(12).buildTimestamp(),
        });
        return resp;
    }
    static async getBlacklist() {
        if (!util_1.Config.get().externalRequests.thirdParty)
            return null;
        const { abuseIpDbApiKey, abuseipdbBlacklistRatelimit } = util_1.Config.get().security;
        if (!abuseIpDbApiKey)
            return null;
        if ((this.blacklistCache?.expires ?? 0) > Date.now())
            return this.blacklistCache.data;
        console.log("[AbuseIPDB] Fetching blacklist...");
        const response = await fetch(`https://api.abuseipdb.com/api/v2/blacklist`, {
            headers: {
                Key: abuseIpDbApiKey,
                Accept: "application/json",
            },
            signal: AbortSignal.timeout(10_000),
        });
        if (!response.ok)
            return null;
        const resp = (await response.json());
        this.blacklistCache = {
            data: resp,
            expires: new extensions_1.DateBuilder().addHours(Math.ceil(24 / abuseipdbBlacklistRatelimit)).buildTimestamp(),
        };
        return resp;
    }
    static async isIpBlacklisted(ip) {
        const { abuseipdbConfidenceScoreTreshold } = util_1.Config.get().security;
        const blacklist = await this.getBlacklist();
        if (!blacklist)
            return false;
        const entry = blacklist.data.find((x) => x.ipAddress === ip);
        if (!entry)
            return false;
        return entry.abuseConfidenceScore >= abuseipdbConfidenceScoreTreshold;
    }
}
exports.AbuseIpDbClient = AbuseIpDbClient;
//# sourceMappingURL=AbuseIpDbClient.js.map