"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.hostAnswerError = exports.hostTransportError = exports.federationError = exports.federationHandler = exports.inboundJson = exports.takeInbound = exports.trustFor = exports.trustDecision = exports.invalidateTrust = exports.instanceBaseUrl = exports.ownInstance = exports.MOVE_PATH = exports.MAX_FEDERATION_BODY = void 0;
exports.trustedSender = trustedSender;
exports.signedFetch = signedFetch;
exports.verifySignedWith = verifySignedWith;
exports.verifyInbound = verifyInbound;
exports.verifyUpgrade = verifyUpgrade;
exports.signedUpgradeHeaders = signedUpgradeHeaders;
exports.federationGate = federationGate;
const tslib_1 = require("tslib");
const body_parser_1 = tslib_1.__importDefault(require("body-parser"));
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const federation_1 = require("./federation");
const federationMedia_1 = require("./federationMedia");
const federationMoves_1 = require("./federationMoves");
exports.MAX_FEDERATION_BODY = util_1.RELAY_BODY_LIMIT;
exports.MOVE_PATH = "/move";
const TRUST_TTL = 30_000;
const nonces = new util_1.NonceCache();
const TRUST_CACHE_LIMIT = 5_000;
const trustCache = new Map();
const SENDER_REFRESH_INTERVAL = 60_000;
let senderRefreshAt = 0;
const ownInstance = () => {
    const id = (0, federation_1.instanceId)();
    if (!id || !util_1.FederationKey.ready)
        throw new util_1.FederationRequestError("not_configured", "This instance has no public address or federation key", 503);
    return id;
};
exports.ownInstance = ownInstance;
const instanceBaseUrl = (id) => id.endsWith(":80") || ((0, util_1.isPrivateInstanceId)(id) && util_1.Config.get().security.allowPrivateNetworkRequests) ? `http://${id.replace(/:80$/, "")}` : `https://${id}`;
exports.instanceBaseUrl = instanceBaseUrl;
const readJson = async (response) => {
    const text = Buffer.from(await response.arrayBuffer()).toString("utf8");
    if (!text)
        return null;
    try {
        return JSON.parse(text);
    }
    catch {
        return { raw: text.slice(0, 2000) };
    }
};
const peerRecord = async (id) => {
    const row = (await database_1.FederationPeer.findOne({ where: { id } })) ?? database_1.FederationPeer.create({ id });
    if (row.public_key && row.well_known)
        return { public_key: row.public_key, protocol: Number(JSON.parse(row.well_known).protocol) || 0 };
    const response = await (0, util_1.fetchPublicUrl)(`${(0, exports.instanceBaseUrl)(id)}/.well-known/meowcord`, { headers: { accept: "application/json" }, redirect: "error" }, 0, {
        maxBytes: 256 * 1024,
        timeoutMs: 10_000,
    });
    if (!response.ok)
        throw new Error(`${id} answered ${response.status} for its well-known document`);
    const wellKnown = (0, util_1.parseWellKnown)(await readJson(response), id);
    if (row.public_key && row.public_key !== wellKnown.public_key)
        throw new Error(`${id} serves a different key than the one first seen`);
    row.public_key = wellKnown.public_key;
    row.well_known = JSON.stringify(wellKnown);
    row.fetched_at = new Date();
    await row.save();
    await (0, federationMoves_1.rememberKeys)([{ instance: id, public_key: wellKnown.public_key }], "peer");
    return { public_key: wellKnown.public_key, protocol: wellKnown.protocol };
};
const invalidateTrust = (id) => {
    if (id)
        trustCache.delete(id);
    else
        trustCache.clear();
    (0, federationMedia_1.invalidateFederatedInstances)();
};
exports.invalidateTrust = invalidateTrust;
const trustDecision = (id) => {
    const cached = trustCache.get(id);
    if (cached && Date.now() - cached.at < TRUST_TTL)
        return cached.value;
    const value = (async () => {
        const { federation } = util_1.Config.get();
        const document = await (0, federation_1.liveDocument)();
        const ownId = (0, federation_1.instanceId)();
        const listed = document?.instances.some((instance) => instance.id === id);
        const peer = document && id !== ownId && !listed && federation.allowUnlistedPeers && federation.peers.includes(id)
            ? await peerRecord(id).catch((error) => {
                console.warn(`[Federation] Could not read the well-known document of ${id}:`, error.message);
                return null;
            })
            : null;
        const decision = (0, util_1.federationTrustDecision)({
            id,
            ownId,
            enabled: federation.enabled,
            document,
            local: await (0, federation_1.localBlocks)(),
            allowUnlistedPeers: federation.allowUnlistedPeers,
            peers: federation.peers,
            peerProtocol: peer?.protocol ?? null,
            movedTo: (0, federationMoves_1.movedTo)(id),
            bridge: document && !listed ? await (0, federationMoves_1.bridgeFor)(id) : null,
        });
        if (!decision.trust)
            return decision;
        if (decision.trust.source === "peer")
            return peer
                ? { trust: { source: "peer", public_key: peer.public_key }, reason: null, detail: null }
                : { trust: null, reason: "peer_unreadable", detail: `${ownId ?? "This instance"} couldn't read the well-known document of ${id}.` };
        return { trust: decision.trust, reason: null, detail: null };
    })();
    if (trustCache.size >= TRUST_CACHE_LIMIT)
        trustCache.clear();
    trustCache.set(id, { at: Date.now(), value });
    value.catch(() => trustCache.delete(id));
    return value;
};
exports.trustDecision = trustDecision;
const trustFor = async (id) => (await (0, exports.trustDecision)(id)).trust;
exports.trustFor = trustFor;
const refreshForUnknownSender = () => {
    if (Date.now() - senderRefreshAt < SENDER_REFRESH_INTERVAL)
        return;
    senderRefreshAt = Date.now();
    (0, federation_1.refreshRegistry)().then(() => (0, exports.invalidateTrust)(), (error) => console.warn("[Federation] Refreshing the registry list for an unknown sender failed:", error.message));
};
async function trustedSender(sender) {
    const decision = await (0, exports.trustDecision)(sender);
    if (decision.trust)
        return decision.trust;
    const own = (0, federation_1.instanceId)() ?? "This instance";
    if (decision.reason === "unlisted" || decision.reason === "no_registry") {
        refreshForUnknownSender();
        throw new util_1.FederationRequestError("unknown_sender", `${own} doesn't know ${sender} yet. ${decision.detail} ${own} is fetching the list again now, so try again in a minute.`, 403);
    }
    throw new util_1.FederationRequestError("not_federated", `${own} doesn't accept requests from ${sender}. ${decision.detail}`, 403);
}
class Buckets {
    capacity;
    perSecond;
    #buckets = new Map();
    constructor(capacity, perSecond) {
        this.capacity = capacity;
        this.perSecond = perSecond;
    }
    take(key, now = Date.now()) {
        const bucket = this.#buckets.get(key) ?? { tokens: this.capacity, at: now };
        bucket.tokens = Math.min(this.capacity, bucket.tokens + ((now - bucket.at) / 1000) * this.perSecond);
        bucket.at = now;
        this.#buckets.set(key, bucket);
        if (bucket.tokens < 1)
            return false;
        bucket.tokens -= 1;
        return true;
    }
}
const inbound = new Buckets(600, 20);
const outbound = new Buckets(1200, 40);
async function signedFetch(instance, method, path, body, timeoutMs = 20_000) {
    const own = (0, exports.ownInstance)();
    const decision = await (0, exports.trustDecision)(instance);
    const trust = decision.trust;
    if (!trust)
        throw new util_1.FederationRequestError("not_federated", `This instance doesn't federate with ${instance}. ${decision.detail}`, 403);
    if (!outbound.take(instance))
        throw new util_1.FederationRequestError("rate_limited", `Too many requests to ${instance}`, 429);
    const url = new URL(path, (0, exports.instanceBaseUrl)(instance));
    const signedPath = `${url.pathname}${url.search}`;
    const payload = body === undefined ? undefined : Buffer.from(JSON.stringify(body), "utf8");
    const headers = (0, util_1.signRequest)({ method, path: signedPath, target: instance, sender: own, body: payload ?? "", privateKey: util_1.FederationKey.privateKey });
    const response = await (0, util_1.fetchPublicUrl)(url.href, { method, headers: { ...headers, accept: "application/json", ...(payload && { "content-type": "application/json" }) }, body: payload, redirect: "error" }, 0, { maxBytes: exports.MAX_FEDERATION_BODY, timeoutMs });
    return { status: response.status, body: (await readJson(response)) };
}
const takeInbound = (sender) => inbound.take(sender);
exports.takeInbound = takeInbound;
const verifyAddressed = (options) => {
    const [own, ...previous] = [(0, exports.ownInstance)(), ...(0, federationMoves_1.ownPreviousIds)()];
    try {
        return (0, util_1.verifyRequest)({ ...options, target: own, nonces });
    }
    catch (error) {
        if (!(error instanceof util_1.FederationRequestError) || error.code !== "bad_signature" || !previous.length)
            throw error;
        for (const target of previous) {
            try {
                return (0, util_1.verifyRequest)({ ...options, target, nonces });
            }
            catch (retry) {
                if (!(retry instanceof util_1.FederationRequestError) || retry.code !== "bad_signature")
                    throw retry;
            }
        }
        throw error;
    }
};
function verifySignedWith(req, body, publicKey) {
    return verifyAddressed({ method: req.method, path: req.originalUrl, headers: req.headers, body, publicKey });
}
async function verifyInbound(req) {
    const own = (0, exports.ownInstance)();
    const sender = (0, util_1.signedRequestSender)(req.headers);
    const trust = await trustedSender(sender);
    if (!inbound.take(sender))
        throw new util_1.FederationRequestError("rate_limited", "Too many requests from this instance", 429);
    const body = Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0);
    verifyAddressed({ method: req.method, path: req.originalUrl, headers: req.headers, body, publicKey: trust.public_key });
    return { sender, own, body };
}
async function verifyUpgrade(req) {
    if (!util_1.Config.get().federation.enabled)
        throw new util_1.FederationRequestError("not_federated", "Federation is turned off on this instance", 403);
    (0, exports.ownInstance)();
    const sender = (0, util_1.signedRequestSender)(req.headers);
    const trust = await trustedSender(sender);
    if (!inbound.take(sender))
        throw new util_1.FederationRequestError("rate_limited", "Too many requests from this instance", 429);
    verifyAddressed({ method: req.method ?? "GET", path: req.url ?? "/", headers: req.headers, body: Buffer.alloc(0), publicKey: trust.public_key });
    return sender;
}
function signedUpgradeHeaders(instance, path) {
    return (0, util_1.signRequest)({ method: "GET", path, target: instance, sender: (0, exports.ownInstance)(), body: Buffer.alloc(0), privateKey: util_1.FederationKey.privateKey });
}
const inboundJson = (body) => {
    if (!body.length)
        return {};
    try {
        const parsed = JSON.parse(body.toString("utf8"));
        if (!parsed || typeof parsed !== "object" || Array.isArray(parsed))
            throw new Error();
        return parsed;
    }
    catch {
        throw new util_1.FederationRequestError("bad_request", "The body is not a JSON object", 400);
    }
};
exports.inboundJson = inboundJson;
const unverifiedBodies = new util_1.ByteBudget(util_1.UNVERIFIED_BODY_BUDGET);
const rawParsers = new Map();
const rawParser = (limit) => {
    let parser = rawParsers.get(limit);
    if (!parser)
        rawParsers.set(limit, (parser = body_parser_1.default.raw({ type: () => true, limit, inflate: false })));
    return parser;
};
async function federationGate(req, res, next) {
    try {
        if (!util_1.Config.get().federation.enabled)
            throw new util_1.FederationRequestError("not_federated", "Federation is turned off on this instance", 403);
        const { sender, limit, reserve } = (0, util_1.precheckSignedRequest)(req.headers, req.path);
        if (req.path !== exports.MOVE_PATH)
            await trustedSender(sender);
        const release = unverifiedBodies.reserve(reserve);
        if (!release)
            throw new util_1.FederationRequestError("busy", "Too many requests are being read, try again", 503);
        res.once("finish", release);
        res.once("close", release);
        rawParser(limit)(req, res, (error) => {
            if (!error)
                return next();
            const status = error.status ?? 400;
            res.status(status === 413 ? 413 : 400).json({
                code: status === 413 ? "too_large" : "bad_request",
                error: status === 413 ? "The body is too large" : "The body could not be read",
            });
        });
    }
    catch (error) {
        const { status, body } = (0, exports.federationError)(error);
        res.status(status).json(body);
    }
}
const federationHandler = (handler) => async (req, res) => {
    try {
        if (!util_1.Config.get().federation.enabled)
            throw new util_1.FederationRequestError("not_federated", "Federation is turned off on this instance", 403);
        const { sender, body } = await verifyInbound(req);
        for (const [key, value] of Object.entries(req.params ?? {}))
            if (typeof value === "string")
                req.params[key] = (0, federationMoves_1.aliasCanonical)(value);
        const result = await handler(req, sender, req.method === "GET" ? {} : (0, federationMoves_1.normalizeMoved)((0, exports.inboundJson)(body)));
        res.status(result.status ?? 200).json(result.body);
    }
    catch (error) {
        const { status, body } = (0, exports.federationError)(error);
        res.status(status).json(body);
    }
};
exports.federationHandler = federationHandler;
const federationError = (error) => {
    if (error instanceof util_1.FederationRequestError)
        return { status: error.status, body: { code: error.code, error: error.message } };
    const status = error?.httpStatus ?? error?.status;
    if (typeof status === "number" && status >= 400 && status < 600)
        return { status, body: { code: error.code ? String(error.code) : "error", error: error.message } };
    console.error("[Federation] Request failed:", error);
    return { status: 500, body: { code: "internal", error: "Internal error" } };
};
exports.federationError = federationError;
const hostTransportError = (instance, error) => (0, util_1.describeHostFailure)(instance, error);
exports.hostTransportError = hostTransportError;
const hostAnswerError = (instance, status, body) => (0, util_1.describeHostAnswer)(instance, status, body, (0, federation_1.instanceId)());
exports.hostAnswerError = hostAnswerError;
//# sourceMappingURL=federationNetwork.js.map