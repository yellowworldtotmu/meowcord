"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.activityHostBase = exports.forgetActivityLookup = void 0;
exports.ActivityHost = ActivityHost;
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const HTTPError_1 = require("lambert-server/HTTPError");
const applicationOutbound_1 = require("@spacebar/api/util/utility/applicationOutbound");
const index_1 = require("./index");
const LOOKUP_TTL = 30_000;
const LOOKUP_LIMIT = 4096;
const LOOKUP_CONCURRENCY = 32;
const lookups = new Map();
const pendingLookups = new Map();
let activeLookups = 0;
const forgetActivityLookup = (applicationId) => {
    lookups.delete(applicationId);
    pendingLookups.delete(applicationId);
};
exports.forgetActivityLookup = forgetActivityLookup;
const lookup = async (applicationId) => {
    const cached = lookups.get(applicationId);
    if (cached && cached.expires > Date.now())
        return cached.activity;
    lookups.delete(applicationId);
    const pending = pendingLookups.get(applicationId);
    if (pending)
        return pending;
    if (activeLookups >= LOOKUP_CONCURRENCY)
        throw new HTTPError_1.HTTPError("Activity lookups are busy", 503);
    activeLookups++;
    const operation = Promise.resolve()
        .then(() => database_1.EmbeddedActivity.findOne({
        where: { application_id: applicationId },
        relations: { application: true },
    }))
        .then((found) => {
        const activity = found && found.application.flags & index_1.APPLICATION_EMBEDDED ? found : null;
        if (pendingLookups.get(applicationId) === operation) {
            if (lookups.size >= LOOKUP_LIMIT)
                lookups.delete(lookups.keys().next().value);
            lookups.set(applicationId, { activity, expires: Date.now() + LOOKUP_TTL });
        }
        return activity;
    })
        .finally(() => {
        activeLookups--;
        if (pendingLookups.get(applicationId) === operation)
            pendingLookups.delete(applicationId);
    });
    pendingLookups.set(applicationId, operation);
    return operation;
};
const activityHostBase = () => (util_1.Config.get().client.activityApplicationHost ?? "")
    .replace(/^(https?:)?\/\//, "")
    .replace(/[:/].*$/, "")
    .toLowerCase();
exports.activityHostBase = activityHostBase;
const matchesPrefix = (pathname, prefix) => {
    const base = prefix.replace(/\/+$/, "");
    return !base || pathname === base || pathname.startsWith(`${base}/`);
};
async function serve(applicationId, req, res) {
    const activity = await lookup(applicationId);
    if (!activity)
        return res.status(404).type("text/plain").send("Unknown activity");
    const [pathname, query] = req.url.split(/\?(.*)/s);
    const search = query ? `?${query}` : "";
    const inner = pathname === "/.proxy" ? "/" : pathname.startsWith("/.proxy/") ? pathname.slice("/.proxy".length) : pathname;
    const mapping = [...activity.url_mappings].sort((a, b) => b.prefix.length - a.prefix.length).find((m) => matchesPrefix(inner, m.prefix));
    if (!mapping)
        return res.status(404).type("text/plain").send("No URL mapping for this path");
    const rest = `/${inner.slice(mapping.prefix.replace(/\/+$/, "").length).replace(/^\/+/, "")}`;
    res.set("Cross-Origin-Resource-Policy", "cross-origin");
    if (!mapping.target.startsWith("builtin://")) {
        const base = new URL(/^https?:\/\//.test(mapping.target) ? mapping.target : `https://${mapping.target}`);
        return (0, applicationOutbound_1.proxyApplicationRequest)(applicationId, `${base.origin}${base.pathname.replace(/\/+$/, "")}${rest}${search}`, req, res);
    }
    const builtin = index_1.BUILTIN_ACTIVITIES[mapping.target.slice("builtin://".length)];
    if (!builtin)
        return res.status(404).type("text/plain").send("Unknown activity");
    res.locals.applicationId = applicationId;
    req.url = `${rest}${search}`;
    builtin.router(req, res, () => {
        if (!res.headersSent)
            res.status(404).type("text/plain").send("Not found");
    });
}
function ActivityHost(req, res, next) {
    const hostname = (req.headers.host ?? "").replace(/:\d+$/, "").toLowerCase();
    const match = /^(\d{15,21})\.([a-z0-9.-]+)$/.exec(hostname);
    if (!match)
        return next();
    const base = (0, exports.activityHostBase)();
    if (base && match[2] !== base)
        return next();
    serve(match[1], req, res).catch((error) => {
        const status = [413, 503, 504].includes(error?.code) ? error.code : 502;
        console.error(`[Activities] ${req.method} application ${match[1]} failed with ${status}`);
        if (!res.headersSent)
            res.status(status)
                .type("text/plain")
                .send(status === 503 ? "External activity requests are disabled or busy" : "Bad gateway");
        else
            res.end();
    });
}
//# sourceMappingURL=ActivityHost.js.map