"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.StopForumSpamClient = void 0;
const util_1 = require("@spacebar/util");
const extensions_1 = require("@spacebar/extensions");
// https://www.stopforumspam.com/usage
class StopForumSpamClient {
    static stopForumSpamIpCache = new Map();
    static stopForumSpamEmailCache = new Map();
    static stopForumSpamUsernameCache = new Map();
    static async checkAsync(email, ipAddress, username) {
        if (!util_1.Config.get().externalRequests.thirdParty)
            return { success: 1 };
        const params = new URLSearchParams();
        const cachedResults = { success: 1 };
        if (email) {
            const cachedEmail = StopForumSpamClient.stopForumSpamEmailCache.get(email);
            if (cachedEmail && cachedEmail.expires > Date.now())
                cachedResults.email = cachedEmail.data;
            else
                params.append("email", email);
        }
        if (ipAddress) {
            const cachedIp = StopForumSpamClient.stopForumSpamIpCache.get(ipAddress);
            if (cachedIp && cachedIp.expires > Date.now())
                cachedResults.ip = cachedIp.data;
            else
                params.append("ip", ipAddress);
        }
        if (username) {
            const cachedUsername = StopForumSpamClient.stopForumSpamUsernameCache.get(username);
            if (cachedUsername && cachedUsername.expires > Date.now())
                cachedResults.username = cachedUsername.data;
            else
                params.append("username", username);
        }
        if (params.toString() === "") {
            // We don't need to fetch anything...
            return cachedResults;
        }
        const response = await fetch(`https://api.stopforumspam.org/api?${params.toString()}&json&confidence`, {
            method: "GET",
            signal: AbortSignal.timeout(10_000),
        });
        if (!response.ok) {
            console.error(`StopForumSpam API request failed with status ${response.status}`);
            throw new Error(`StopForumSpam API request failed with status ${response.status}`);
        }
        const data = (await response.json());
        if (data.success !== 1) {
            console.error("StopForumSpam API request was not successful");
            throw new Error("StopForumSpam API request was not successful");
        }
        if (data.ip)
            StopForumSpamClient.stopForumSpamIpCache.set(data.ip.value, {
                data: data.ip,
                expires: new extensions_1.DateBuilder().addHours(12).buildTimestamp(),
            });
        if (data.email)
            StopForumSpamClient.stopForumSpamEmailCache.set(data.email.value, {
                data: data.email,
                expires: new extensions_1.DateBuilder().addHours(12).buildTimestamp(),
            });
        if (data.username)
            StopForumSpamClient.stopForumSpamUsernameCache.set(data.username.value, {
                data: data.username,
                expires: new extensions_1.DateBuilder().addHours(12).buildTimestamp(),
            });
        return data;
    }
}
exports.StopForumSpamClient = StopForumSpamClient;
//# sourceMappingURL=StopForumSpamClient.js.map