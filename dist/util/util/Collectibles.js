"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Collectibles = exports.CollectibleItemType = void 0;
const tslib_1 = require("tslib");
const promises_1 = tslib_1.__importDefault(require("node:fs/promises"));
const node_path_1 = tslib_1.__importDefault(require("node:path"));
const Constants_1 = require("./Constants");
const Config_1 = require("./Config");
const Branding_1 = require("./Branding");
const ProcessLifecycle_1 = require("./ProcessLifecycle");
const SteamFrames_1 = require("./SteamFrames");
var CollectibleItemType;
(function (CollectibleItemType) {
    CollectibleItemType[CollectibleItemType["AVATAR_DECORATION"] = 0] = "AVATAR_DECORATION";
    CollectibleItemType[CollectibleItemType["PROFILE_EFFECT"] = 1] = "PROFILE_EFFECT";
    CollectibleItemType[CollectibleItemType["NAMEPLATE"] = 2] = "NAMEPLATE";
    CollectibleItemType[CollectibleItemType["PROFILE_FRAME"] = 3] = "PROFILE_FRAME";
    CollectibleItemType[CollectibleItemType["BUNDLE"] = 1000] = "BUNDLE";
    CollectibleItemType[CollectibleItemType["VARIANTS_GROUP"] = 3000] = "VARIANTS_GROUP";
})(CollectibleItemType || (exports.CollectibleItemType = CollectibleItemType = {}));
const SOURCES = {
    catalog: {
        url: process.env.COLLECTIBLES_CATALOG_URL,
        file: node_path_1.default.join(Constants_1.ASSETS_FOLDER, "collectibles.json"),
    },
    effects: {
        url: process.env.PROFILE_EFFECTS_CATALOG_URL,
        file: node_path_1.default.join(Constants_1.ASSETS_FOLDER, "profile-effects.json"),
    },
};
const EXTERNAL_REFRESH = process.env.COLLECTIBLES_EXTERNAL_REFRESH === "true";
const refreshHours = Number(process.env.COLLECTIBLES_REFRESH_HOURS || 12);
const REFRESH_MS = (Number.isFinite(refreshHours) && refreshHours > 0 ? Math.max(refreshHours, 1 / 60) : 12) * 3_600_000;
const DOWNLOAD_TIMEOUT_MS = 5000;
let catalog;
let catalogGeneration = 0;
let refreshTimer;
let stopping = false;
let customSource;
const withCustom = async (base) => {
    const custom = await customSource?.().catch((e) => {
        console.error("[Collectibles] could not load the custom packs", e);
        return undefined;
    });
    if (!custom)
        return { ...base, builtin: base.categories };
    const products = new Map(base.products);
    const items = new Map(base.items);
    for (const category of custom.categories)
        for (const product of category.products) {
            products.set(product.sku_id, product);
            for (const item of product.items)
                items.set(item.sku_id, item);
        }
    // hidden packs only leave the shop, so people who already have their items can keep using them
    const hidden = new Set(custom.hidden);
    const builtin = base.categories
        .map((category, index) => {
        const override = custom.overrides?.[category.sku_id];
        const result = {
            ...category,
            position: override?.position ?? index,
            customized: !!override && Object.keys(override).length > 0,
        };
        if (override?.name !== undefined) {
            result.name = override.name;
            result.hero_block_title = override.name;
        }
        if (override?.summary !== undefined)
            result.summary = override.summary;
        if (override?.banner_url !== undefined) {
            for (const field of ["hero_banner_url", "catalog_banner_url", "featured_block_url", "mobile_banner_url", "mobile_hero_url"])
                result[field] = override.banner_url;
            result.hero_banner_animated_url = null;
        }
        if (override?.logo_url !== undefined) {
            result.logo_url = override.logo_url;
            result.hero_logo_url = override.logo_url;
        }
        return result;
    })
        .sort((a, b) => a.position - b.position);
    return {
        categories: [...custom.categories, ...builtin.filter((x) => !hidden.has(x.sku_id))],
        products,
        items,
        builtin,
    };
};
const localize = (raw) => {
    const branded = raw.replace(/\bDiscord\b/g, JSON.stringify((0, Branding_1.instanceName)()).slice(1, -1));
    const cdn = Config_1.Config.get().cdn.endpointPublic?.replace(/\/+$/, "");
    if (!cdn)
        return branded;
    return branded.replaceAll("https://cdn.discordapp.com/assets/content/", `${cdn}/content-assets/`).replaceAll("https://cdn.discordapp.com/media/v1/", `${cdn}/media/v1/`);
};
const parse = (raw, effectsRaw) => {
    const steam = (0, SteamFrames_1.steamFrameCategory)();
    const categories = [
        ...JSON.parse(localize(raw)).sort((a, b) => (BigInt(b.sku_id) > BigInt(a.sku_id) ? 1 : -1)),
        ...(steam.products.length ? [steam] : []),
    ];
    const effects = new Map((effectsRaw ? JSON.parse(localize(effectsRaw)) : []).map((x) => [x.sku_id, x]));
    const products = new Map();
    const items = new Map();
    const index = (product) => {
        product.items = product.items?.map((item) => (item.type === CollectibleItemType.PROFILE_EFFECT && !item.effects ? { ...effects.get(item.sku_id), ...item } : item));
        product.prices = Object.fromEntries(Object.entries((product.prices ?? {})).map(([group, { country_prices }]) => [
            group,
            {
                country_prices: {
                    ...country_prices,
                    prices: country_prices.prices.map((price) => ({ ...price, amount: 0 })),
                },
            },
        ]));
        product.unpublished_at = null;
        // the client keys its product list by listing id, so products without one (most of the mirror) collapse into one
        product.store_listing_id ??= product.sku_id;
        product.premium_type = 2;
        product.hide_badge = true;
        // the same product shows up in several places, some with its items left out (inside bundles, for one); keep a
        // copy that has them. Frames have no asset or effects, so a copy with layers counts too
        const known = products.get(product.sku_id);
        const detailed = (x) => (x.items ?? []).some((item) => item.asset || item.effects || item.layers);
        if (!known || (detailed(product) && !detailed(known)) || (product.items?.length ?? 0) > (known.items?.length ?? 0))
            products.set(product.sku_id, product);
        for (const item of product.items ?? []) {
            const known = items.get(item.sku_id);
            if (!known || Object.keys(item).length > Object.keys(known).length)
                items.set(item.sku_id, item);
        }
        product.bundled_products?.forEach(index);
        product.variants?.forEach(index);
    };
    for (const category of categories) {
        category.unpublished_at = null;
        category.products.forEach(index);
    }
    const hydrated = new Set();
    const usable = (product) => {
        if (!hydrated.has(product)) {
            hydrated.add(product);
            product.items = (product.items ?? []).map((item) => items.get(item.sku_id) ?? item);
        }
        return (product.items.every((item) => item.type !== CollectibleItemType.PROFILE_EFFECT || Array.isArray(item.effects)) &&
            (product.bundled_products ?? []).every(usable) &&
            (product.variants ?? []).every(usable));
    };
    for (const [sku_id, product] of products)
        if (!usable(product))
            products.delete(sku_id);
    for (const [sku_id, item] of items)
        if (item.type === CollectibleItemType.PROFILE_EFFECT && !Array.isArray(item.effects))
            items.delete(sku_id);
    for (const category of categories) {
        category.products = category.products.filter(usable);
        if (Array.isArray(category.hero_ranking))
            category.hero_ranking = category.hero_ranking.filter((sku_id) => products.has(sku_id));
    }
    return { categories, products, items };
};
const download = async ({ url, file }) => {
    if (!EXTERNAL_REFRESH || !url)
        return undefined;
    const res = await fetch(url, { signal: AbortSignal.timeout(DOWNLOAD_TIMEOUT_MS) }).catch(() => undefined);
    if (!res?.ok) {
        console.error(`[Collectibles] could not fetch ${url}: ${res?.status ?? "network error"}`);
        return undefined;
    }
    const raw = await res.text().catch(() => undefined);
    if (!raw)
        return undefined;
    try {
        if (!Array.isArray(JSON.parse(raw)))
            throw new Error("not an array");
    }
    catch (e) {
        console.error(`[Collectibles] ${url} is invalid`, e);
        return undefined;
    }
    return raw;
};
const read = async (source) => {
    const stat = await promises_1.default.stat(source.file).catch(() => undefined);
    return {
        raw: stat ? await promises_1.default.readFile(source.file, "utf8").catch(() => undefined) : undefined,
        stale: !stat || Date.now() - stat.mtimeMs > REFRESH_MS,
    };
};
let lastRefresh = null;
let refreshing;
const refreshOnce = async () => {
    const generation = catalogGeneration;
    if (!EXTERNAL_REFRESH || !SOURCES.catalog.url) {
        const next = await load(false);
        if (generation === catalogGeneration)
            catalog = Promise.resolve(next);
        const missing = !(await promises_1.default.stat(SOURCES.catalog.file).catch(() => undefined));
        lastRefresh = {
            at: new Date().toISOString(),
            ok: true,
            categories: next.categories.length,
            products: next.products.size,
            ...(missing
                ? {
                    error: `There is no catalogue to load. Put a collectibles.json snapshot in the assets folder, or set COLLECTIBLES_EXTERNAL_REFRESH=true and COLLECTIBLES_CATALOG_URL to download one.`,
                }
                : {}),
        };
        return lastRefresh;
    }
    const [raw, effectsRaw] = await Promise.all([download(SOURCES.catalog), download(SOURCES.effects)]);
    if (!raw) {
        lastRefresh = {
            at: new Date().toISOString(),
            ok: false,
            error: `Could not download ${SOURCES.catalog.url}`,
        };
        return lastRefresh;
    }
    const next = await withCustom(parse(raw, effectsRaw ?? (await promises_1.default.readFile(SOURCES.effects.file, "utf8").catch(() => undefined))));
    const save = async (source, data) => {
        if (!data)
            return;
        const temporary = `${source.file}.${process.pid}.tmp`;
        try {
            await promises_1.default.writeFile(temporary, data);
            await promises_1.default.rename(temporary, source.file);
        }
        catch (error) {
            await promises_1.default.unlink(temporary).catch(() => undefined);
            console.error(`[Collectibles] could not cache ${node_path_1.default.basename(source.file)}`, error);
        }
    };
    await Promise.all([save(SOURCES.catalog, raw), save(SOURCES.effects, effectsRaw)]);
    if (generation === catalogGeneration)
        catalog = Promise.resolve(next);
    console.log(`[Collectibles] refreshed catalog: ${next.categories.length} categories, ${next.products.size} products`);
    lastRefresh = {
        at: new Date().toISOString(),
        ok: true,
        categories: next.categories.length,
        products: next.products.size,
        ...(effectsRaw
            ? {}
            : {
                error: `Kept the cached profile effects, ${SOURCES.effects.url} could not be downloaded`,
            }),
    };
    return lastRefresh;
};
const refresh = () => {
    if (refreshing)
        return refreshing;
    if (stopping)
        return Promise.resolve({
            at: new Date().toISOString(),
            ok: false,
            error: "Server is shutting down",
        });
    refreshing = refreshOnce()
        .catch((error) => {
        lastRefresh = {
            at: new Date().toISOString(),
            ok: false,
            error: error instanceof Error ? error.message : "Could not refresh catalog",
        };
        return lastRefresh;
    })
        .finally(() => {
        refreshing = undefined;
    });
    return refreshing;
};
ProcessLifecycle_1.ProcessLifecycle.eventEmitter.on("stopping", async () => {
    stopping = true;
    clearInterval(refreshTimer);
    refreshTimer = undefined;
    await Promise.allSettled([refreshing, catalog]);
});
const sourceStatus = async ({ url, file }) => {
    const stat = await promises_1.default.stat(file).catch(() => undefined);
    return {
        url: url ?? null,
        external_refresh_enabled: EXTERNAL_REFRESH && !!url,
        file: node_path_1.default.basename(file),
        size: stat?.size ?? null,
        updated_at: stat?.mtime.toISOString() ?? null,
    };
};
const load = async (backgroundRefresh = true) => {
    if (!stopping && backgroundRefresh && EXTERNAL_REFRESH && SOURCES.catalog.url)
        refreshTimer ??= setInterval(() => void refresh(), REFRESH_MS).unref();
    const [catalogFile, effectsFile] = await Promise.all([read(SOURCES.catalog), read(SOURCES.effects)]);
    if (!stopping && backgroundRefresh && EXTERNAL_REFRESH && SOURCES.catalog.url && (catalogFile.stale || effectsFile.stale))
        void refresh();
    if (catalogFile.raw) {
        try {
            return withCustom(parse(catalogFile.raw, effectsFile.raw));
        }
        catch (error) {
            console.error("[Collectibles] could not parse local snapshots", error);
        }
    }
    return withCustom(parse("[]"));
};
const listedSkus = (category) => category.products.map((x) => x.sku_id);
const SEARCH_TYPES = {
    AVATAR_DECORATION: CollectibleItemType.AVATAR_DECORATION,
    PROFILE_EFFECT: CollectibleItemType.PROFILE_EFFECT,
    NAMEPLATE: CollectibleItemType.NAMEPLATE,
    PROFILE_FRAME: CollectibleItemType.PROFILE_FRAME,
    BUNDLE: CollectibleItemType.BUNDLE,
};
// what a product counts as for the shop's item type filter; a variants group counts as what its variants are
const searchType = (product) => {
    if (product.type === CollectibleItemType.VARIANTS_GROUP)
        return product.variants?.[0]?.type;
    return product.type in CollectibleItemType ? product.type : undefined;
};
const searchText = (product, category) => [product.name, product.summary, category.name, ...(product.items ?? []).flatMap((item) => [item.label, item.title, item.description])]
    .filter((x) => typeof x === "string")
    .join(" ")
    .toLowerCase();
let searchIndex;
const searchableTypes = new Set(Object.values(SEARCH_TYPES));
const getSearchIndex = (snapshot) => {
    if (searchIndex?.snapshot === snapshot)
        return searchIndex;
    const seen = new Set();
    const entries = [];
    for (const category of snapshot.categories)
        for (const product of category.products) {
            if (seen.has(product.sku_id))
                continue;
            seen.add(product.sku_id);
            const type = searchType(product);
            if (type !== undefined && searchableTypes.has(type))
                entries.push({ product, category, type });
        }
    return (searchIndex = { snapshot, entries, sorted: new Map() });
};
const compareRecency = (a, b) => {
    const left = (a.recency ??= (0, SteamFrames_1.steamFrameRecency)(a.product.sku_id) ?? BigInt(a.product.sku_id));
    const right = (b.recency ??= (0, SteamFrames_1.steamFrameRecency)(b.product.sku_id) ?? BigInt(b.product.sku_id));
    return left > right ? 1 : left < right ? -1 : 0;
};
const orderedSearchEntries = (index, alphabetical, direction) => {
    const key = `${alphabetical ? "name" : "recency"}:${direction}`;
    let ordered = index.sorted.get(key);
    if (!ordered) {
        ordered = index.entries.slice().sort((a, b) => direction * (alphabetical ? a.product.name.localeCompare(b.product.name) : compareRecency(a, b)));
        index.sorted.set(key, ordered);
    }
    return ordered;
};
exports.Collectibles = {
    get: () => (catalog ??= load()),
    refresh,
    setCustomSource(source) {
        customSource = source;
        catalogGeneration++;
        catalog = undefined;
    },
    /** Rebuilds the catalog from the cached files, for when the custom packs change. */
    reload() {
        catalogGeneration++;
        catalog = undefined;
    },
    async status() {
        const [catalogSource, effectsSource] = await Promise.all([sourceStatus(SOURCES.catalog), sourceStatus(SOURCES.effects)]);
        const loaded = catalog ? await catalog : null;
        return {
            catalog: catalogSource,
            effects: effectsSource,
            refresh_interval_hours: REFRESH_MS / 3_600_000,
            loaded: loaded
                ? {
                    categories: loaded.categories.length,
                    products: loaded.products.size,
                    items: loaded.items.size,
                }
                : null,
            last_refresh: lastRefresh,
        };
    },
    async categories() {
        return (await exports.Collectibles.get()).categories;
    },
    /** Every pack of the mirrored catalog, including hidden ones. */
    async builtinCategories() {
        const loaded = await exports.Collectibles.get();
        return loaded.builtin ?? loaded.categories;
    },
    async product(sku_id) {
        return (await exports.Collectibles.get()).products.get(sku_id);
    },
    async item(sku_id, type) {
        const { items, products } = await exports.Collectibles.get();
        const item = items.get(sku_id) ?? products.get(sku_id)?.items.find((x) => x.type === type);
        return item?.type === type ? item : undefined;
    },
    async grantable(sku_id) {
        const product = await exports.Collectibles.product(sku_id);
        if (!product)
            return [];
        if (product.type === CollectibleItemType.BUNDLE)
            return [product.sku_id, ...(product.bundled_products ?? []).map((x) => x.sku_id)];
        if (product.type === CollectibleItemType.VARIANTS_GROUP)
            return (product.variants ?? []).map((x) => x.sku_id);
        return [product.sku_id];
    },
    /** The shop's search and browse tabs: listed products filtered and sorted, as SKU ids the client looks up in what it loaded. */
    async search(options) {
        const wanted = new Set((options.item_types ?? []).flatMap((type) => (type in SEARCH_TYPES ? [SEARCH_TYPES[type]] : [])));
        const terms = (options.search ?? "").toLowerCase().split(/\s+/).filter(Boolean);
        const direction = options.sort_direction === "asc" ? 1 : -1;
        const index = getSearchIndex(await exports.Collectibles.get());
        const relevance = options.sort_type === "relevance";
        const entries = options.sort_type === "popularity"
            ? direction === -1
                ? index.entries
                : index.entries.slice().reverse()
            : relevance && terms.length
                ? index.entries
                : orderedSearchEntries(index, options.sort_type === "alphabetical" || options.sort_type === "price", relevance ? -1 : direction);
        const found = [];
        for (const entry of entries) {
            if (wanted.size && !wanted.has(entry.type))
                continue;
            if (options.first_party === false && entry.product.is_first_party !== false)
                continue;
            let score = 0;
            if (terms.length) {
                const text = (entry.text ??= searchText(entry.product, entry.category));
                if (!terms.every((term) => text.includes(term)))
                    continue;
                if (relevance) {
                    const name = (entry.name ??= entry.product.name.toLowerCase());
                    score = terms.reduce((sum, term) => sum + (name === term ? 4 : name.startsWith(term) ? 3 : name.includes(term) ? 2 : 1), 0);
                }
            }
            found.push({ entry, score });
        }
        if (relevance && terms.length)
            found.sort((a, b) => direction * (a.score - b.score) || -compareRecency(a.entry, b.entry));
        const offset = Math.max(0, options.offset ?? 0);
        const limit = Math.min(Math.max(1, options.limit ?? 50), 200);
        return {
            skus: found.slice(offset, offset + limit).map((x) => x.entry.product.sku_id),
            pagination: { offset, limit, total: found.length, has_more: offset + limit < found.length },
        };
    },
    async shop() {
        const listed = (await exports.Collectibles.categories()).filter((x) => x.products.length);
        const [hero, ...rest] = listed;
        const ranked = listed.flatMap(listedSkus);
        return {
            shop_blocks: [
                ...(hero
                    ? [
                        {
                            type: 0,
                            category_sku_id: hero.sku_id,
                            category_store_listing_id: hero.store_listing_id ?? hero.sku_id,
                            name: hero.name,
                            title: hero.hero_block_title ?? hero.name,
                            summary: hero.summary ?? "",
                            ranked_sku_ids: hero.hero_ranking ?? listedSkus(hero),
                            unpublished_at: null,
                            banner_text_color: hero.banner_text_color ?? null,
                            hero_banner_url: hero.hero_banner_url ?? hero.catalog_banner_url ?? null,
                            hero_banner_animated_url: hero.hero_banner_animated_url ?? null,
                            hero_logo_url: hero.hero_logo_url ?? hero.logo_url ?? null,
                            mobile_hero_url: hero.mobile_hero_url ?? null,
                            banner_display_config: hero.hero_banner_display_config ?? null,
                            logo_display_config: hero.hero_logo_display_config ?? null,
                        },
                    ]
                    : []),
                {
                    type: 1,
                    subblocks: rest
                        .filter((x) => x.featured_block_url)
                        .slice(0, 3)
                        .map((category) => ({
                        type: 0,
                        category_store_listing_id: category.store_listing_id ?? category.sku_id,
                        category_sku_id: category.sku_id,
                        name: category.name,
                        unpublished_at: null,
                        body_text: category.summary?.trim() || null,
                        banner_text_color: null,
                        banner_url: category.featured_block_url,
                        asset_url: category.logo_url ?? null,
                    })),
                },
                { type: 2, ranked_sku_ids: ranked, sorted_sku_ids: { recommended: null, popular: ranked } },
            ],
            categories: listed,
        };
    },
};
//# sourceMappingURL=Collectibles.js.map