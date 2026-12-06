"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.localDecorationSkus = exports.localOf = exports.canonicalOf = exports.normalize = exports.forgetMappings = exports.clearMappingCaches = void 0;
exports.canonicalIds = canonicalIds;
exports.localIds = localIds;
exports.localReferences = localReferences;
exports.toWire = toWire;
exports.fromWire = fromWire;
const typeorm_1 = require("typeorm");
const database_1 = require("@spacebar/database");
const schemas_1 = require("@spacebar/schemas");
const util_1 = require("@spacebar/util");
const federationMedia_1 = require("./federationMedia");
const federationMoves_1 = require("./federationMoves");
const federationNetwork_1 = require("./federationNetwork");
const federationQuota_1 = require("./federationQuota");
const CACHE_LIMIT = 50_000;
const toCanonicalCache = new Map();
const toLocalCache = new Map();
const remember = (canonical, local) => {
    if (toCanonicalCache.size > CACHE_LIMIT)
        toCanonicalCache.clear();
    if (toLocalCache.size > CACHE_LIMIT)
        toLocalCache.clear();
    toCanonicalCache.set(local, canonical);
    toLocalCache.set(canonical, local);
};
const clearMappingCaches = () => {
    toCanonicalCache.clear();
    toLocalCache.clear();
};
exports.clearMappingCaches = clearMappingCaches;
const forgetMappings = (localIds) => {
    for (const id of localIds) {
        const canonical = toCanonicalCache.get(id);
        toCanonicalCache.delete(id);
        if (canonical)
            toLocalCache.delete(canonical);
    }
};
exports.forgetMappings = forgetMappings;
const normalize = (value) => (value === undefined ? value : JSON.parse(JSON.stringify(value, util_1.JSONReplacer)));
exports.normalize = normalize;
async function canonicalIds(localIds) {
    const own = (0, federationNetwork_1.ownInstance)();
    const result = new Map();
    const missing = [];
    for (const id of new Set(localIds)) {
        if (!util_1.SNOWFLAKE.test(id))
            continue;
        const cached = toCanonicalCache.get(id);
        if (cached)
            result.set(id, cached);
        else
            missing.push(id);
    }
    for (let offset = 0; offset < missing.length; offset += 500) {
        const rows = await database_1.FederatedObject.find({ where: { local_id: (0, typeorm_1.In)(missing.slice(offset, offset + 500)) } });
        for (const row of rows) {
            remember(row.canonical, row.local_id);
            result.set(row.local_id, row.canonical);
        }
    }
    for (const id of missing)
        if (!result.has(id))
            result.set(id, `@${id}@${own}`);
    return result;
}
const canonicalOf = async (localId) => (await canonicalIds([localId])).get(localId) ?? `@${localId}@${(0, federationNetwork_1.ownInstance)()}`;
exports.canonicalOf = canonicalOf;
async function localIds(canonicals, options = {}) {
    const originals = new Map();
    for (const canonical of new Set(canonicals)) {
        const effective = (0, federationMoves_1.aliasCanonical)(canonical);
        originals.set(effective, [...(originals.get(effective) ?? []), canonical]);
    }
    const resolved = await resolvedLocalIds(originals.keys(), options);
    const result = new Map();
    for (const [effective, local] of resolved)
        for (const original of originals.get(effective) ?? [effective])
            result.set(original, local);
    return result;
}
async function resolvedLocalIds(canonicals, options) {
    const own = (0, federationNetwork_1.ownInstance)();
    const result = new Map();
    const missing = [];
    for (const canonical of new Set(canonicals)) {
        const parsed = (0, util_1.parseCanonicalId)(canonical);
        if (!parsed)
            continue;
        if (parsed.instance === own) {
            result.set(canonical, parsed.id);
            continue;
        }
        const cached = toLocalCache.get(canonical);
        if (cached)
            result.set(canonical, cached);
        else
            missing.push(canonical);
    }
    for (let offset = 0; offset < missing.length; offset += 500) {
        const rows = await database_1.FederatedObject.find({ where: { canonical: (0, typeorm_1.In)(missing.slice(offset, offset + 500)) } });
        for (const row of rows) {
            remember(row.canonical, row.local_id);
            result.set(row.canonical, row.local_id);
        }
    }
    if (options.create === false)
        return result;
    let creating = missing.filter((canonical) => !result.has(canonical));
    if (options.sender && creating.length) {
        const sender = options.sender;
        const perInstance = new Map();
        for (const canonical of creating) {
            const { instance } = (0, util_1.parseCanonicalId)(canonical);
            perInstance.set(instance, (perInstance.get(instance) ?? 0) + 1);
        }
        const refused = new Set();
        for (const instance of perInstance.keys())
            if (instance !== sender && !(await (0, federationNetwork_1.trustFor)(instance).catch(() => null)))
                refused.add(instance);
        creating = creating.filter((canonical) => !refused.has((0, util_1.parseCanonicalId)(canonical).instance));
        if (creating.length > (0, federationQuota_1.newObjectsPerRequest)())
            throw new util_1.FederationRequestError("quota_exceeded", `A request may introduce at most ${(0, federationQuota_1.newObjectsPerRequest)()} new ids`, 507);
        for (const [instance, count] of perInstance)
            if (!refused.has(instance))
                await (0, federationQuota_1.assertQuota)("objects", instance, count);
    }
    for (const canonical of creating) {
        const parsed = (0, util_1.parseCanonicalId)(canonical);
        const timestamp = util_1.SNOWFLAKE.test(parsed.id) ? util_1.Snowflake.timestampOf(parsed.id) : Date.now();
        for (let attempt = 0; attempt < 5 && !result.has(canonical); attempt++) {
            const local_id = util_1.Snowflake.generateAt(timestamp);
            try {
                await database_1.FederatedObject.insert({ canonical, local_id, instance: parsed.instance, created_at: new Date() });
                remember(canonical, local_id);
                result.set(canonical, local_id);
                (0, federationQuota_1.quotaAdded)("objects", parsed.instance);
            }
            catch {
                const existing = await database_1.FederatedObject.findOne({ where: { canonical } });
                if (existing) {
                    remember(existing.canonical, existing.local_id);
                    result.set(canonical, existing.local_id);
                }
            }
        }
    }
    return result;
}
const CANONICAL_REFERENCE = /<(@!?|@&|#|a?:\w{1,32}:)(@\d{1,20}@[a-z0-9.:-]+)>/g;
async function localReferences(text) {
    const map = await localIds([...text.matchAll(CANONICAL_REFERENCE)].map((match) => match[2]), { create: false });
    return text.replace(CANONICAL_REFERENCE, (match, prefix, canonical) => (map.has(canonical) ? `<${prefix}${map.get(canonical)}>` : match));
}
const localOf = async (canonical, create = true) => (await localIds([canonical], { create })).get(canonical) ?? null;
exports.localOf = localOf;
async function toWire(value) {
    const own = (0, federationNetwork_1.ownInstance)();
    const normalized = (0, exports.normalize)(value);
    const skus = (0, util_1.collectibleSkus)(normalized);
    const map = await canonicalIds([...(0, util_1.collectOutgoingIds)(normalized), ...skus]);
    const result = (0, util_1.rewriteOutgoing)(normalized, map, own, (user, original) => {
        const parsed = (0, util_1.parseCanonicalId)(map.get(original));
        if (parsed && parsed.instance !== own && typeof user.username === "string")
            user.username = (0, util_1.stripHandle)(user.username, parsed.instance);
    });
    return skus.size ? (0, util_1.canonicalizeDecorations)(result, map, own) : result;
}
const localDecorationSkus = (sender) => async (wanted) => {
    const own = (0, federationNetwork_1.ownInstance)();
    const result = new Map();
    const remote = [];
    const canonicalOfRef = (ref) => `@${ref.sku}@${ref.instance ?? sender}`;
    for (const ref of wanted) {
        const type = ref.type ?? util_1.CollectibleItemType.AVATAR_DECORATION;
        const known = await util_1.Collectibles.item(ref.sku, type).catch(() => undefined);
        const art = type === util_1.RemoteCollectibleType.AVATAR_DECORATION || type === util_1.RemoteCollectibleType.NAMEPLATE;
        if (known && (!art || known.asset === ref.asset))
            result.set((0, util_1.decorationKey)(ref), ref.sku);
        else if (type !== util_1.RemoteCollectibleType.PROFILE_FRAME && (ref.instance ?? sender) !== own)
            remote.push(ref);
    }
    if (!remote.length)
        return result;
    const mapped = await localIds(remote.map(canonicalOfRef), { sender });
    for (const ref of remote) {
        const local = mapped.get(canonicalOfRef(ref));
        if (local)
            result.set((0, util_1.decorationKey)(ref), local);
    }
    return result;
};
exports.localDecorationSkus = localDecorationSkus;
async function fromWire(value, sender, onUsers) {
    const own = (0, federationNetwork_1.ownInstance)();
    const normalized = (0, federationMoves_1.normalizeMoved)((0, exports.normalize)(value));
    const map = await localIds((0, util_1.collectIncomingIds)(normalized), { sender });
    const remote = [];
    const local = [];
    const result = (0, util_1.rewriteIncoming)(normalized, map, own, (user, original) => {
        const parsed = (0, util_1.parseCanonicalId)(original);
        if (!parsed || typeof user.id !== "string")
            return;
        if (parsed.instance === own)
            local.push(user);
        else {
            user.username = (0, util_1.remoteHandle)(String(user.username), parsed.instance);
            user.discriminator = "0";
            (0, util_1.sanitizeRemoteUser)(user);
            const trusted = parsed.instance === sender;
            remote.push({ local_id: user.id, canonical: original, instance: parsed.instance, object: user, trusted });
            if (!trusted)
                local.push(user);
        }
    });
    await (0, util_1.localizeDecorations)(result, sender, (0, exports.localDecorationSkus)(sender));
    if (remote.length && onUsers)
        await onUsers(remote);
    if (local.length) {
        const rows = await database_1.User.find({
            where: { id: (0, typeorm_1.In)([...new Set(local.map((user) => user.id))]) },
            select: Object.fromEntries(schemas_1.PublicUserProjection.map((key) => [key, true])),
        });
        const byId = new Map(rows.map((row) => [row.id, row.toPublicUser()]));
        for (const user of local) {
            const row = byId.get(user.id);
            if (row)
                Object.assign(user, (0, exports.normalize)(row));
        }
    }
    return (0, federationMedia_1.rewriteRemoteMedia)(result, sender);
}
//# sourceMappingURL=federationIds.js.map