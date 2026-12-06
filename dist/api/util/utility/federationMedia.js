"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.forwardUpload = exports.federationUploadLimit = exports.forwardedUpload = exports.verifyUploadPath = exports.rewriteUploadUrl = exports.clearFederationMediaCache = exports.fetchRemoteMedia = exports.remoteMediaFor = exports.rewriteRemoteMedia = exports.federatedInstance = exports.federatedInstances = exports.invalidateFederatedInstances = exports.setInstanceResolver = exports.setRemoteLookup = exports.homeCdnBase = exports.federationMediaCacheSeconds = exports.federationMediaMaxFileSize = exports.uploadForwards = exports.UPLOAD_FORWARD_BUDGET = exports.FederationMediaError = void 0;
const tslib_1 = require("tslib");
const node_crypto_1 = tslib_1.__importDefault(require("node:crypto"));
const typeorm_1 = require("typeorm");
const file_type_1 = require("file-type");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const federation_1 = require("./federation");
class FederationMediaError extends Error {
    status;
    retryAfter;
    constructor(status, message, retryAfter) {
        super(message);
        this.status = status;
        this.retryAfter = retryAfter;
    }
}
exports.FederationMediaError = FederationMediaError;
const FETCH_HARD_LIMIT = 64 * 1024 * 1024;
exports.UPLOAD_FORWARD_BUDGET = 256 * 1024 * 1024;
exports.uploadForwards = new util_1.ByteBudget(exports.UPLOAD_FORWARD_BUDGET);
const MAX_ACTIVE_FETCHES = 16;
const MISSING_TTL = 60_000;
const INSTANCE_TTL = 30_000;
const UPLOAD_TTL = 24 * 60 * 60 * 1000;
let remoteLookup = null;
let instanceResolver = null;
let instanceCache = null;
let activeFetches = 0;
const bounded = (value, fallback, max) => (typeof value === "number" && Number.isSafeInteger(value) && value > 0 ? Math.min(value, max) : fallback);
const mediaConfig = () => util_1.Config.get().federation.media ?? {};
const federationMediaMaxFileSize = () => bounded(mediaConfig().maxFileSize, 50 * 1024 * 1024, FETCH_HARD_LIMIT);
exports.federationMediaMaxFileSize = federationMediaMaxFileSize;
const federationMediaCacheSeconds = () => bounded(mediaConfig().cacheSeconds, 3600, 7 * 24 * 3600);
exports.federationMediaCacheSeconds = federationMediaCacheSeconds;
const cacheBytes = () => bounded(mediaConfig().cacheSize, 64 * 1024 * 1024, 4 * 1024 * 1024 * 1024);
const cache = new util_1.ByteLru(cacheBytes);
const missing = new Map();
const inflight = new Map();
const limiter = new util_1.WindowLimiter(() => bounded(mediaConfig().requestsPerMinute, 600, 1_000_000));
const homeCdnBase = () => (util_1.Config.get().cdn.endpointPublic || (0, federation_1.instanceUrl)() || "").replace(/\/+$/, "");
exports.homeCdnBase = homeCdnBase;
const setRemoteLookup = (fn) => {
    remoteLookup = fn;
};
exports.setRemoteLookup = setRemoteLookup;
const setInstanceResolver = (fn) => {
    instanceResolver = fn;
    instanceCache = null;
};
exports.setInstanceResolver = setInstanceResolver;
const invalidateFederatedInstances = () => {
    instanceCache = null;
};
exports.invalidateFederatedInstances = invalidateFederatedInstances;
const loadInstances = async () => {
    const instances = new Map();
    const { federation } = util_1.Config.get();
    if (!federation.enabled)
        return instances;
    const own = (0, federation_1.instanceId)();
    const document = await (0, federation_1.currentDocument)();
    const local = await (0, federation_1.localBlocks)();
    const blocks = (0, util_1.blockSets)(document, local);
    if ((0, util_1.isDocumentLive)(document))
        for (const entry of document.instances)
            if (entry.state === "active" && entry.protocol >= util_1.FEDERATION_PROTOCOL && entry.id !== own && !blocks.instance(entry.id))
                instances.set(entry.id, { id: entry.id, url: new URL(entry.url).origin });
    const peers = (0, util_1.effectivePeers)(federation.peers, { allowUnlistedPeers: federation.allowUnlistedPeers, ownId: own, document, local });
    if (peers.length)
        for (const row of await database_1.FederationPeer.find({ where: { id: (0, typeorm_1.In)(peers) } })) {
            const known = (() => {
                try {
                    return row.well_known ? JSON.parse(row.well_known) : null;
                }
                catch {
                    return null;
                }
            })();
            if (typeof known?.url !== "string" || (0, util_1.instanceIdFromUrl)(known.url) !== row.id || Number(known.protocol) < util_1.FEDERATION_PROTOCOL)
                continue;
            instances.set(row.id, { id: row.id, url: new URL(known.url).origin });
        }
    return instances;
};
const federatedInstances = () => {
    if (!instanceCache || Date.now() - instanceCache.at > INSTANCE_TTL) {
        const value = loadInstances();
        instanceCache = { at: Date.now(), value };
        value.catch(exports.invalidateFederatedInstances);
    }
    return instanceCache.value;
};
exports.federatedInstances = federatedInstances;
const federatedInstance = async (id) => {
    if (!(0, util_1.isInstanceId)(id) || id === (0, federation_1.instanceId)())
        return null;
    if (instanceResolver)
        return instanceResolver(id).catch(() => null);
    return (await (0, exports.federatedInstances)()).get(id) ?? null;
};
exports.federatedInstance = federatedInstance;
const rewriteRemoteMedia = async (value, instanceId) => {
    const cdn = (0, exports.homeCdnBase)();
    if (!cdn)
        return value;
    const origins = new Map();
    for (const instance of (await (0, exports.federatedInstances)()).values())
        origins.set(instance.url, instance.id);
    const source = await (0, exports.federatedInstance)(instanceId);
    if (source)
        origins.set(source.url, source.id);
    return (0, util_1.rewriteMediaUrls)(value, origins, cdn);
};
exports.rewriteRemoteMedia = rewriteRemoteMedia;
const remoteMediaFor = async (localId) => {
    if (!remoteLookup || !/^\d{1,20}$/.test(localId))
        return null;
    const found = await remoteLookup(localId).catch(() => null);
    if (!found)
        return null;
    const remoteId = (0, util_1.parseCanonicalId)(found.remoteId)?.id ?? found.remoteId;
    if (typeof remoteId !== "string" || !/^\d{1,20}$/.test(remoteId) || !(await (0, exports.federatedInstance)(found.instance)))
        return null;
    return { instance: found.instance, remoteId };
};
exports.remoteMediaFor = remoteMediaFor;
const fetchRemoteMedia = async (instanceId, pathname, search = "") => {
    const kind = (0, util_1.federatedMediaKind)(pathname);
    if (!kind)
        throw new FederationMediaError(404, "Not a federated media path");
    const instance = await (0, exports.federatedInstance)(instanceId);
    if (!instance)
        throw new FederationMediaError(403, "This instance does not federate with that instance");
    const query = (0, util_1.filterMediaQuery)(search);
    const key = `${instance.id}${pathname}${query}`;
    const cached = cache.get(key);
    if (cached)
        return cached;
    const missingUntil = missing.get(key);
    if (missingUntil && missingUntil > Date.now())
        throw new FederationMediaError(404, "Not found on the remote instance");
    const pending = inflight.get(key);
    if (pending)
        return pending;
    if (!limiter.take(instance.id))
        throw new FederationMediaError(429, "Too many media requests to that instance", limiter.retryAfter(instance.id));
    if (activeFetches >= MAX_ACTIVE_FETCHES)
        throw new FederationMediaError(503, "The media proxy is busy", 1);
    activeFetches++;
    const task = (async () => {
        let response;
        try {
            response = await (0, util_1.fetchPublicUrl)(`${instance.url}${pathname}${query}`, { redirect: "error", headers: { accept: "*/*", "user-agent": "Meowcord federation media" } }, 0, {
                maxBytes: (0, util_1.federatedMediaMaxBytes)(pathname, (0, exports.federationMediaMaxFileSize)()),
                timeoutMs: 20_000,
            });
        }
        catch (error) {
            const message = String(error?.message ?? error);
            if (/byte limit/.test(message))
                throw new FederationMediaError(413, "The remote file is too large");
            if (/redirect/i.test(message))
                throw new FederationMediaError(502, "The remote instance answered with a redirect");
            throw new FederationMediaError(502, "The remote instance could not be reached");
        }
        if (response.status === 404 || response.status === 410) {
            if (missing.size >= 4096)
                missing.delete(missing.keys().next().value);
            missing.set(key, Date.now() + MISSING_TTL);
            throw new FederationMediaError(404, "Not found on the remote instance");
        }
        if (response.status !== 200)
            throw new FederationMediaError(502, `The remote instance answered ${response.status}`);
        const body = Buffer.from(await response.arrayBuffer());
        const sniffed = await (0, file_type_1.fileTypeFromBuffer)(body).catch(() => undefined);
        const contentType = (0, util_1.federatedMediaType)(kind, sniffed?.mime ?? response.headers.get("content-type"));
        if (!contentType)
            throw new FederationMediaError(415, "The remote file is not an allowed media type");
        const media = {
            body,
            size: body.length,
            contentType,
            etag: response.headers.get("etag"),
            lastModified: response.headers.get("last-modified"),
        };
        cache.set(key, media, (0, exports.federationMediaCacheSeconds)() * 1000);
        return media;
    })().finally(() => {
        activeFetches--;
        inflight.delete(key);
    });
    inflight.set(key, task);
    return task;
};
exports.fetchRemoteMedia = fetchRemoteMedia;
const clearFederationMediaCache = () => {
    cache.trim(0);
    missing.clear();
};
exports.clearFederationMediaCache = clearFederationMediaCache;
const uploadSignature = (instance, expires, path) => node_crypto_1.default.createHmac("sha256", util_1.Config.get().security.requestSignature).update(`federation-upload\n${instance}\n${expires}\n${path}`).digest("base64url");
const remoteUploadTarget = (instance, remoteUploadUrl) => {
    if (typeof remoteUploadUrl !== "string" || !URL.canParse(remoteUploadUrl))
        return null;
    const url = new URL(remoteUploadUrl);
    if (url.origin !== instance.url || url.username || url.password || url.hash || !(0, util_1.isFederatedUploadPath)(url.pathname))
        return null;
    return url;
};
const rewriteUploadUrl = async (remoteUploadUrl, instanceId, now = Date.now()) => {
    const instance = await (0, exports.federatedInstance)(instanceId);
    const url = instance && remoteUploadTarget(instance, remoteUploadUrl);
    const cdn = (0, exports.homeCdnBase)();
    if (!instance || !url || !cdn)
        return null;
    const expires = Math.floor((now + UPLOAD_TTL) / 1000);
    const path = `${url.pathname}${url.search}`;
    return `${cdn}${util_1.FEDERATION_UPLOAD_PREFIX}/${instance.id}/${expires}.${uploadSignature(instance.id, expires, path)}${path}`;
};
exports.rewriteUploadUrl = rewriteUploadUrl;
const verifyUploadPath = (instanceId, token, path, now = Date.now()) => {
    const match = /^(\d{1,12})\.([A-Za-z0-9_-]{43})$/.exec(token);
    if (!match || Number(match[1]) * 1000 < now)
        return false;
    const expected = Buffer.from(uploadSignature(instanceId, Number(match[1]), path));
    const given = Buffer.from(match[2]);
    return expected.length === given.length && node_crypto_1.default.timingSafeEqual(expected, given);
};
exports.verifyUploadPath = verifyUploadPath;
const FORWARDED_UPLOAD_TTL = 24 * 60 * 60 * 1000;
const FORWARDED_UPLOAD_LIMIT = 20_000;
const forwardedUploads = new Map();
const rememberForwardedUpload = (pathname, body) => {
    const name = (() => {
        try {
            return decodeURIComponent(pathname.replace(/^\/attachments\//, ""));
        }
        catch {
            return null;
        }
    })();
    if (!name)
        return;
    if (forwardedUploads.size >= FORWARDED_UPLOAD_LIMIT) {
        const now = Date.now();
        for (const [key, entry] of forwardedUploads)
            if (now - entry.at > FORWARDED_UPLOAD_TTL)
                forwardedUploads.delete(key);
        if (forwardedUploads.size >= FORWARDED_UPLOAD_LIMIT)
            forwardedUploads.delete(forwardedUploads.keys().next().value);
    }
    forwardedUploads.set(name, { size: body.length, sha256: node_crypto_1.default.createHash("sha256").update(body).digest("base64url"), at: Date.now() });
};
const forwardedUpload = (uploadedFilename) => {
    const entry = forwardedUploads.get(uploadedFilename);
    return entry && Date.now() - entry.at <= FORWARDED_UPLOAD_TTL ? entry : null;
};
exports.forwardedUpload = forwardedUpload;
const federationUploadLimit = () => Math.min(bounded(util_1.Config.get().cdn.maxAttachmentSize, FETCH_HARD_LIMIT, FETCH_HARD_LIMIT), FETCH_HARD_LIMIT);
exports.federationUploadLimit = federationUploadLimit;
const forwardUpload = async (instanceId, remoteUploadUrl, stream, options = {}) => {
    const instance = await (0, exports.federatedInstance)(instanceId);
    if (!instance)
        throw new FederationMediaError(403, "This instance does not federate with that instance");
    const url = remoteUploadTarget(instance, remoteUploadUrl);
    if (!url)
        throw new FederationMediaError(400, "Not an upload URL of that instance");
    const limit = (0, exports.federationUploadLimit)();
    if (options.contentLength !== undefined && (!Number.isSafeInteger(options.contentLength) || options.contentLength > limit))
        throw new FederationMediaError(413, "The file is too large to forward");
    if (!limiter.take(`upload:${instance.id}`))
        throw new FederationMediaError(429, "Too many uploads to that instance", limiter.retryAfter(`upload:${instance.id}`));
    const release = exports.uploadForwards.reserve(options.contentLength ?? limit);
    if (!release)
        throw new FederationMediaError(503, "Too many uploads are being forwarded right now", 5);
    let response;
    let forwarded = Buffer.alloc(0);
    try {
        const parts = [];
        let size = 0;
        for await (const part of stream) {
            const chunk = Buffer.from(part);
            size += chunk.length;
            if (size > (options.contentLength ?? limit))
                throw new FederationMediaError(413, "The file is too large to forward");
            parts.push(chunk);
        }
        forwarded = Buffer.concat(parts, size);
        response = await (0, util_1.fetchPublicUrl)(url.href, {
            method: "PUT",
            redirect: "error",
            body: forwarded,
            headers: { "content-type": options.contentType || "application/octet-stream", "user-agent": "Meowcord federation media" },
        }, 0, { maxBytes: Math.max(limit, 1), timeoutMs: 30_000 });
    }
    catch (error) {
        release();
        if (error instanceof FederationMediaError)
            throw error;
        const message = String(error?.message ?? error);
        if (/byte limit/.test(message))
            throw new FederationMediaError(413, "The file is too large to forward");
        if (/redirect/i.test(message))
            throw new FederationMediaError(502, "The remote instance answered with a redirect");
        throw new FederationMediaError(502, "The remote instance could not be reached");
    }
    try {
        const body = Buffer.from(await response.arrayBuffer()).subarray(0, 64 * 1024);
        if (response.ok)
            rememberForwardedUpload(url.pathname, forwarded);
        return { status: response.status, body, contentType: response.headers.get("content-type") };
    }
    finally {
        release();
    }
};
exports.forwardUpload = forwardUpload;
//# sourceMappingURL=federationMedia.js.map