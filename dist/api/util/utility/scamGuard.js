"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.scamListStatus = exports.describeScam = void 0;
exports.ownHosts = ownHosts;
exports.scamMatchFor = scamMatchFor;
exports.refreshScamList = refreshScamList;
exports.refreshScamListWhenDue = refreshScamListWhenDue;
exports.startScamListRefresh = startScamListRefresh;
const util_1 = require("@spacebar/util");
const ProcessLifecycle_1 = require("../../../util/util/ProcessLifecycle");
const ScamLinks_1 = require("@spacebar/util/util/ScamLinks");
const DAY = 24 * 60 * 60 * 1000;
const MAX_LIST_BYTES = 8 * 1024 * 1024;
const remote = {
    domains: new Set(),
    url: "",
    fetchedAt: null,
    error: null,
    running: false,
};
let timer = null;
function ownHosts() {
    const { general, api, cdn, gateway } = util_1.Config.get();
    const hosts = new Set();
    for (const value of [general.serverName, api.endpointPublic, cdn.endpointPublic, gateway.endpointPublic]) {
        if (!value)
            continue;
        try {
            hosts.add(new URL(/^[a-z]+:\/\//i.test(value) ? value : `https://${value}`).hostname.toLowerCase());
        }
        catch { }
    }
    return [...hosts];
}
function scamMatchFor(content, accountCreatedAt, now = Date.now()) {
    const scam = util_1.Config.get().automod.scam;
    if (!scam.enabled || !content)
        return null;
    return (0, ScamLinks_1.findScamLink)(content, {
        ownHosts: ownHosts(),
        allowDomains: scam.allowDomains,
        extraDomains: scam.extraDomains,
        remoteDomains: remote.url === scam.remoteListUrl ? remote.domains : undefined,
        newAccount: scam.shortenerAccountAgeDays > 0 && now - accountCreatedAt < scam.shortenerAccountAgeDays * DAY,
        lookalikes: scam.lookalikes,
        giftBait: scam.giftBait,
        qrLogin: scam.qrLogin,
        ipLoggers: scam.ipLoggers,
    });
}
const describeScam = (match) => `${match.kind.replace("_", " ")}${match.host ? ` ${match.host}` : ""}: ${match.reason}`.slice(0, 200);
exports.describeScam = describeScam;
const scamListStatus = () => ({
    url: remote.url || null,
    domains: remote.domains.size,
    fetched_at: remote.fetchedAt,
    error: remote.error,
});
exports.scamListStatus = scamListStatus;
async function refreshScamList() {
    const { remoteListUrl } = util_1.Config.get().automod.scam;
    if (!remoteListUrl) {
        remote.domains = new Set();
        remote.url = "";
        remote.fetchedAt = null;
        remote.error = null;
        return (0, exports.scamListStatus)();
    }
    if (remote.running)
        return (0, exports.scamListStatus)();
    remote.running = true;
    try {
        const response = await (0, util_1.fetchPublicUrl)(remoteListUrl, { headers: { accept: "text/plain, application/json" } }, 2, { maxBytes: MAX_LIST_BYTES, timeoutMs: 20_000 });
        if (!response.ok)
            throw new Error(`the list answered ${response.status}`);
        const domains = (0, ScamLinks_1.parseScamList)(Buffer.from(await response.arrayBuffer()).toString("utf8"));
        remote.domains = domains;
        remote.url = remoteListUrl;
        remote.fetchedAt = new Date();
        remote.error = null;
        console.log(`[Automod] loaded ${domains.size} scam domains from ${remoteListUrl}`);
    }
    catch (error) {
        remote.error = error.message ?? String(error);
        console.error(`[Automod] couldn't load the scam list from ${remoteListUrl}:`, remote.error);
    }
    finally {
        remote.running = false;
    }
    return (0, exports.scamListStatus)();
}
const due = { last: 0, attempted: null };
function refreshScamListWhenDue() {
    const { remoteListUrl, remoteListRefreshMinutes } = util_1.Config.get().automod.scam;
    const every = Math.max(15, remoteListRefreshMinutes || 360) * 60_000;
    if (remoteListUrl === due.attempted && Date.now() - due.last < every)
        return undefined;
    due.attempted = remoteListUrl;
    due.last = Date.now();
    return refreshScamList().catch(() => undefined);
}
function startScamListRefresh() {
    if (timer)
        return;
    let stopped = false;
    let refreshing;
    const tick = () => {
        if (stopped)
            return;
        refreshing = refreshScamListWhenDue() ?? refreshing;
    };
    tick();
    timer = setInterval(tick, 60_000);
    timer.unref?.();
    ProcessLifecycle_1.ProcessLifecycle.eventEmitter.once("stopping", async () => {
        stopped = true;
        if (timer)
            clearInterval(timer);
        await refreshing;
    });
}
//# sourceMappingURL=scamGuard.js.map