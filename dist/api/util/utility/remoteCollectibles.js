"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.remoteCollectibleProduct = remoteCollectibleProduct;
exports.remoteDecorationFor = remoteDecorationFor;
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const federationMedia_1 = require("./federationMedia");
const federationNetwork_1 = require("./federationNetwork");
const store_1 = require("./store");
const FOUND_TTL = 10 * 60_000;
const MISSING_TTL = 60_000;
const CACHE_LIMIT = 5000;
const cache = new Map();
const inflight = new Map();
async function fetchRemoteProduct(sku) {
    const row = await database_1.FederatedObject.findOne({ where: { local_id: sku }, select: { canonical: true, instance: true } });
    const parsed = row ? (0, util_1.parseCanonicalId)(row.canonical) : null;
    if (!row || !parsed || !(await (0, federationNetwork_1.trustFor)(row.instance).catch(() => null)))
        return null;
    const response = await (0, federationNetwork_1.signedFetch)(row.instance, "GET", `/federation/v2/collectibles/${encodeURIComponent(row.canonical)}`, undefined, 10_000);
    if (response.status !== 200)
        return null;
    const decoration = (0, util_1.readRemoteDecorationItem)(response.body, sku);
    if (decoration)
        return (0, store_1.freeProduct)({ sku_id: sku, name: decoration.label, summary: "", type: util_1.CollectibleItemType.AVATAR_DECORATION }, decoration);
    const item = (0, util_1.readRemoteProfileEffectItem)(response.body, parsed.id, sku, (0, federationMedia_1.homeCdnBase)());
    if (!item)
        return null;
    return (0, store_1.freeProduct)({ sku_id: sku, name: item.title, summary: item.description, type: util_1.CollectibleItemType.PROFILE_EFFECT }, item);
}
async function remoteCollectibleProduct(sku) {
    if (!util_1.Config.get().federation.enabled || !/^\d{1,20}$/.test(sku))
        return null;
    const cached = cache.get(sku);
    if (cached && Date.now() - cached.at < (cached.product ? FOUND_TTL : MISSING_TTL))
        return cached.product;
    const pending = inflight.get(sku);
    if (pending)
        return pending;
    const task = fetchRemoteProduct(sku)
        .catch(() => null)
        .then((product) => {
        if (cache.size >= CACHE_LIMIT)
            cache.delete(cache.keys().next().value);
        cache.set(sku, { at: Date.now(), product });
        return product;
    })
        .finally(() => inflight.delete(sku));
    inflight.set(sku, task);
    return task;
}
async function remoteDecorationFor(instance, sku) {
    const row = await database_1.FederatedObject.findOne({ where: { local_id: sku }, select: { canonical: true, instance: true } });
    const parsed = row ? (0, util_1.parseCanonicalId)(row.canonical) : null;
    if (!row || !parsed || row.instance !== instance)
        return undefined;
    const item = (await remoteCollectibleProduct(sku))?.items[0];
    if (item?.type !== util_1.CollectibleItemType.AVATAR_DECORATION || !item.asset)
        return undefined;
    const own = await util_1.Collectibles.item(parsed.id, util_1.CollectibleItemType.AVATAR_DECORATION).catch(() => undefined);
    return { asset: item.asset, sku_id: own?.asset === item.asset ? parsed.id : sku };
}
//# sourceMappingURL=remoteCollectibles.js.map