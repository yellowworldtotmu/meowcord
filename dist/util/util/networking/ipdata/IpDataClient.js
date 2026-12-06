"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.IpDataClient = void 0;
const extensions_1 = require("@spacebar/extensions");
const util_1 = require("@spacebar/util");
class IpDataClient {
    static ipInfoCache = new Map();
    static async getIpInfo(ip) {
        if (!util_1.Config.get().externalRequests.thirdParty)
            return null;
        const { ipdataApiKey } = util_1.Config.get().security;
        if (!ipdataApiKey)
            return null;
        if ((this.ipInfoCache.get(ip)?.expires ?? 0) > Date.now())
            return this.ipInfoCache.get(ip).data;
        const response = await fetch(`https://eu-api.ipdata.co/${encodeURIComponent(ip)}?api-key=${encodeURIComponent(ipdataApiKey)}`, { signal: AbortSignal.timeout(10_000) });
        if (!response.ok)
            return null;
        const data = (await response.json());
        this.ipInfoCache.set(ip, {
            data: data,
            expires: new extensions_1.DateBuilder().addHours(12).buildTimestamp(),
        });
        return data;
    }
}
exports.IpDataClient = IpDataClient;
//# sourceMappingURL=IpDataClient.js.map