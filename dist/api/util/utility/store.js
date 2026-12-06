"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.serializeStorePack = exports.deleteAllStoreArt = exports.storeItemComplete = exports.sortStoreByPosition = exports.packArtUrl = exports.freeProduct = exports.artPath = exports.deleteStoreArt = exports.isAnimatedArt = exports.EFFECT_HEIGHT = exports.EFFECT_WIDTH = exports.FRAME_OVERFLOW_HORIZONTAL = exports.FRAME_INNER_WIDTH = exports.NAMEPLATE_PALETTES = exports.STORE_ITEM_TYPES = void 0;
exports.uploadStoreArt = uploadStoreArt;
exports.applyStoreArt = applyStoreArt;
exports.assertKeepsMainArt = assertKeepsMainArt;
exports.deleteStoreArtPaths = deleteStoreArtPaths;
exports.deleteStorePackArt = deleteStorePackArt;
exports.serializeStoreItem = serializeStoreItem;
exports.groupStoreItems = groupStoreItems;
exports.applyStoreItemSettings = applyStoreItemSettings;
exports.clearStoreSelections = clearStoreSelections;
const Sql_1 = require("@spacebar/database/Sql");
const HTTPError_1 = require("lambert-server/HTTPError");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
// the admin panel's store: its packs and items, turned into the shapes discord's catalog uses, so the client's shop,
// claiming and equipping treat them like any other collectible
exports.STORE_ITEM_TYPES = [util_1.CollectibleItemType.AVATAR_DECORATION, util_1.CollectibleItemType.PROFILE_EFFECT, util_1.CollectibleItemType.NAMEPLATE, util_1.CollectibleItemType.PROFILE_FRAME];
exports.NAMEPLATE_PALETTES = ["crimson", "berry", "sky", "teal", "forest", "bubble_gum", "violet", "cobalt", "clover", "lemon", "white", "black"];
const DEFAULT_SUMMARIES = {
    [util_1.CollectibleItemType.AVATAR_DECORATION]: "Give your avatar a new look.",
    [util_1.CollectibleItemType.PROFILE_EFFECT]: "Show this effect when others view your profile.",
    [util_1.CollectibleItemType.NAMEPLATE]: "Make your name stand out in servers and chats.",
    [util_1.CollectibleItemType.PROFILE_FRAME]: "Elevate and wrap your profile with a frame.",
};
// profile frames are drawn at this width, with this much art past each side
exports.FRAME_INNER_WIDTH = 1200;
exports.FRAME_OVERFLOW_HORIZONTAL = 56;
// profile effects play over the whole profile card at this size
exports.EFFECT_WIDTH = 450;
exports.EFFECT_HEIGHT = 880;
const STYLES = {
    background_colors: [5793266, 2303786],
    button_colors: [5793266, 5793266],
    confetti_colors: [43772, 15774258, 16414587, 3000177, 9739511],
};
// everything on this instance is free; the client still wants a price to show
const FREE = {
    country_prices: { country_code: "US", prices: [{ amount: 0, currency: "usd", exponent: 2 }] },
};
const ANIMATED_TYPES = ["image/apng", "image/gif", "image/gifv"];
const artUrl = (path, hash) => `${util_1.Config.get().cdn.endpointPublic?.replace(/\/+$/, "")}/media/v1/collectibles-shop/${path}${hash ? `?v=${hash}` : ""}`;
/** Uploads a data: URI to media/v1/collectibles-shop/<path>; returns its hash and type. */
async function uploadStoreArt(path, dataUri, field) {
    const match = /^data:([\w.+/-]+);base64,(.+)$/s.exec(dataUri);
    if (!match)
        throw new HTTPError_1.HTTPError(`${field} must be a data: URI`, 400);
    const result = (await (0, util_1.uploadFile)(`/media/v1/collectibles-shop/${path}`, {
        buffer: Buffer.from(match[2], "base64"),
        mimetype: match[1],
        originalname: field,
    }).catch((e) => {
        throw new HTTPError_1.HTTPError(`${field}: ${e?.message ?? "the CDN refused the file"}`, 400);
    }));
    return { hash: result.hash, contentType: result.content_type };
}
const isAnimatedArt = (dataUri) => ANIMATED_TYPES.some((type) => dataUri.startsWith(`data:${type};`)) || isAnimatedPng(dataUri);
exports.isAnimatedArt = isAnimatedArt;
// browsers report APNGs as image/png, so look for the animation chunk
const isAnimatedPng = (dataUri) => {
    if (!dataUri.startsWith("data:image/png;"))
        return false;
    const head = Buffer.from(dataUri.slice(dataUri.indexOf(",") + 1, dataUri.indexOf(",") + 1 + 4096), "base64");
    return head.includes("acTL");
};
const deleteStoreArt = (path) => (0, util_1.deleteFile)(`/media/v1/collectibles-shop/${path}`).catch(() => undefined);
exports.deleteStoreArt = deleteStoreArt;
/** Where each uploaded slot of an item lives under its SKU; frame layers go where the client asks, <sku>/<layer id>/static. */
const artPath = (item, slot) => (slot.startsWith("layer:") ? `${item.id}/${slot.slice("layer:".length)}/static` : `${item.id}/${slot}`);
exports.artPath = artPath;
function toCatalogItem(item) {
    const assets = item.data.assets ?? {};
    const base = { type: item.type, sku_id: item.id };
    switch (item.type) {
        case util_1.CollectibleItemType.AVATAR_DECORATION: {
            const hash = (assets.animated ?? assets.static)?.replace(/^a_/, "");
            if (!hash)
                return null;
            return { ...base, asset: assets.animated ? `a_${hash}` : hash, label: item.label };
        }
        case util_1.CollectibleItemType.NAMEPLATE:
            if (!assets.static)
                return null;
            return {
                ...base,
                asset: `nameplates/custom/${item.id}/`,
                label: item.label,
                palette: item.data.palette ?? "violet",
            };
        case util_1.CollectibleItemType.PROFILE_EFFECT: {
            if (!assets.effect)
                return null;
            const effect = artUrl((0, exports.artPath)(item, "effect"), assets.effect);
            const thumbnail = assets.thumbnail ? artUrl((0, exports.artPath)(item, "thumbnail"), assets.thumbnail) : effect;
            return {
                ...base,
                id: item.id,
                title: item.name,
                description: item.summary || DEFAULT_SUMMARIES[item.type],
                accessibilityLabel: item.label,
                animationType: 2,
                thumbnailPreviewSrc: thumbnail,
                reducedMotionSrc: assets.reduced ? artUrl((0, exports.artPath)(item, "reduced"), assets.reduced) : thumbnail,
                effects: [
                    {
                        src: effect,
                        loop: item.data.loop ?? true,
                        height: exports.EFFECT_HEIGHT,
                        width: exports.EFFECT_WIDTH,
                        duration: item.data.duration ?? 3000,
                        start: 0,
                        loopDelay: 0,
                        position: { x: 0, y: 0 },
                        zIndex: 100,
                        randomizedSources: [],
                    },
                ],
            };
        }
        case util_1.CollectibleItemType.PROFILE_FRAME: {
            const layers = (item.data.layers ?? []).filter((layer) => assets[`layer:${layer.id}`]);
            if (!layers.length)
                return null;
            return {
                ...base,
                label: item.label,
                layers: layers.map((layer) => ({
                    id: layer.id,
                    type: "staple",
                    order: layer.order,
                    anchor: layer.anchor,
                    responsive: false,
                })),
                inner_width: exports.FRAME_INNER_WIDTH,
                overflow_top: item.data.overflow_top ?? 0,
                overflow_bottom: item.data.overflow_bottom ?? 0,
                overflow_horizontal: exports.FRAME_OVERFLOW_HORIZONTAL,
            };
        }
        default:
            return null;
    }
}
const freeProduct = (product, catalogItem) => ({
    sku_id: product.sku_id,
    store_listing_id: product.sku_id,
    name: product.name,
    summary: product.summary || DEFAULT_SUMMARIES[product.type],
    styles: STYLES,
    preview_assets: null,
    items: [catalogItem],
    type: product.type,
    premium_type: 2,
    hide_badge: true,
    unpublished_at: null,
    ...(product.category_sku_id && { category_sku_id: product.category_sku_id }),
    prices: { "0": FREE, "4": FREE },
    google_sku_ids: {},
    is_first_party: true,
});
exports.freeProduct = freeProduct;
const toProduct = (item, catalogItem) => (0, exports.freeProduct)({ sku_id: item.id, name: item.name, summary: item.summary, type: item.type, category_sku_id: item.pack_id }, catalogItem);
const packArtUrl = (pack, slot) => {
    const hash = slot === "banner" ? pack.banner_hash : pack.logo_hash;
    return hash ? artUrl(`${pack.id}/${slot}`, hash) : null;
};
exports.packArtUrl = packArtUrl;
const sortStoreByPosition = (a, b) => a.position - b.position || +a.created_at - +b.created_at || a.id.length - b.id.length || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
exports.sortStoreByPosition = sortStoreByPosition;
async function customCollectibles() {
    const [packs, items, hidden] = await Promise.all([database_1.StorePack.find(), database_1.StoreItem.find(), database_1.StoreHiddenPack.find()]);
    const grouped = groupStoreItems(items);
    const categories = packs.sort(exports.sortStoreByPosition).map((pack) => {
        const products = (grouped.get(pack.id) ?? []).flatMap((item) => {
            const catalogItem = toCatalogItem(item);
            return catalogItem ? [toProduct(item, catalogItem)] : [];
        });
        const banner = (0, exports.packArtUrl)(pack, "banner");
        return {
            sku_id: pack.id,
            name: pack.name,
            summary: pack.summary || " ",
            store_listing_id: pack.id,
            styles: STYLES,
            hero_ranking: products.map((x) => x.sku_id),
            products,
            hero_banner_url: banner,
            catalog_banner_url: banner,
            featured_block_url: banner,
            mobile_banner_url: banner,
            logo_url: (0, exports.packArtUrl)(pack, "logo"),
            pdp_bg_url: null,
            mobile_bg_url: null,
            unpublished_at: null,
        };
    });
    return {
        categories,
        hidden: hidden.filter((x) => x.hidden !== false).map((x) => x.sku_id),
        overrides: Object.fromEntries(hidden.map((pack) => {
            const metadata = pack.customization ?? {};
            return [
                pack.sku_id,
                {
                    ...(metadata.name !== undefined ? { name: metadata.name } : {}),
                    ...(metadata.summary !== undefined ? { summary: metadata.summary } : {}),
                    ...(metadata.position !== undefined ? { position: metadata.position } : {}),
                    ...(metadata.banner_hash ? { banner_url: artUrl(`builtin/${pack.sku_id}/banner`, metadata.banner_hash) } : {}),
                    ...(metadata.logo_hash ? { logo_url: artUrl(`builtin/${pack.sku_id}/logo`, metadata.logo_hash) } : {}),
                },
            ];
        })),
    };
}
/** Whether a store item has the art it needs to show up in the shop. */
const storeItemComplete = (item) => toCatalogItem(item) !== null;
exports.storeItemComplete = storeItemComplete;
util_1.Collectibles.setCustomSource(customCollectibles);
const FRAME_SLOTS = ["front_top", "front_bottom", "back_top", "back_bottom"];
const setSlot = async (item, slot, data, field) => {
    if (data === undefined)
        return;
    const assets = (item.data.assets ??= {});
    if (data === null) {
        if (assets[slot])
            await (0, exports.deleteStoreArt)((0, exports.artPath)(item, slot));
        delete assets[slot];
        return;
    }
    assets[slot] = (await uploadStoreArt((0, exports.artPath)(item, slot), data, field)).hash;
};
/** Uploads or removes the art in \`art\` for the item's type, updating item.data. */
async function applyStoreArt(item, art = {}) {
    switch (item.type) {
        case util_1.CollectibleItemType.AVATAR_DECORATION:
            // animated decorations live in the animated slot, still ones in static; the client asks for animated first
            if (art.image !== undefined) {
                const animated = !!art.image && (0, exports.isAnimatedArt)(art.image);
                // upload first, so a refused file leaves the old art in place
                await setSlot(item, animated ? "animated" : "static", art.image, "image");
                await setSlot(item, animated ? "static" : "animated", null, "image");
            }
            break;
        case util_1.CollectibleItemType.NAMEPLATE:
            if (art.static && (0, exports.isAnimatedArt)(art.static))
                throw new HTTPError_1.HTTPError("The nameplate's still image can't be animated, upload the animation as its motion", 400);
            await setSlot(item, "static", art.static, "static");
            // the client plays a video, or an animated image where it can't
            if (art.motion !== undefined) {
                const video = !!art.motion && /^data:video\//.test(art.motion);
                await setSlot(item, video ? "video" : "animated", art.motion, "motion");
                await setSlot(item, video ? "animated" : "video", null, "motion");
            }
            break;
        case util_1.CollectibleItemType.PROFILE_EFFECT:
            await setSlot(item, "effect", art.effect, "effect");
            await setSlot(item, "thumbnail", art.thumbnail, "thumbnail");
            await setSlot(item, "reduced", art.reduced, "reduced");
            break;
        case util_1.CollectibleItemType.PROFILE_FRAME: {
            const replacements = new Map();
            try {
                for (const slot of FRAME_SLOTS) {
                    const data = art[slot];
                    if (!data)
                        continue;
                    const id = util_1.Snowflake.generate();
                    const uploaded = await uploadStoreArt((0, exports.artPath)(item, `layer:${id}`), data, slot);
                    replacements.set(slot, { id, hash: uploaded.hash });
                }
            }
            catch (error) {
                await deleteStoreArtPaths(Array.from(replacements.values(), ({ id }) => (0, exports.artPath)(item, `layer:${id}`)));
                throw error;
            }
            for (const slot of FRAME_SLOTS) {
                if (art[slot] === undefined)
                    continue;
                const [order, anchor] = slot.split("_");
                const layers = (item.data.layers ??= []);
                const old = layers.find((layer) => layer.order === order && layer.anchor === anchor);
                if (old) {
                    await setSlot(item, `layer:${old.id}`, null, slot);
                    layers.splice(layers.indexOf(old), 1);
                }
                const replacement = replacements.get(slot);
                if (!replacement)
                    continue;
                layers.push({ id: replacement.id, order, anchor });
                (item.data.assets ??= {})[`layer:${replacement.id}`] = replacement.hash;
            }
            break;
        }
        default:
            break;
    }
}
const MAIN_ART = {
    [util_1.CollectibleItemType.AVATAR_DECORATION]: ["image"],
    [util_1.CollectibleItemType.PROFILE_EFFECT]: ["effect"],
    [util_1.CollectibleItemType.NAMEPLATE]: ["static"],
};
/** Refuses art changes that would leave the item without its main art, before anything is deleted. */
function assertKeepsMainArt(item, art = {}) {
    const removed = (MAIN_ART[item.type] ?? []).some((slot) => art[slot] === null);
    const frameLeft = item.type !== util_1.CollectibleItemType.PROFILE_FRAME ||
        FRAME_SLOTS.some((slot) => art[slot] || (art[slot] === undefined && item.data.layers?.some((layer) => `${layer.order}_${layer.anchor}` === slot)));
    if (removed || !frameLeft)
        throw new HTTPError_1.HTTPError("That would remove the item's main art; upload a replacement instead", 400);
}
/** Removes every uploaded file of an item. */
async function deleteStoreArtPaths(paths) {
    const iterator = paths[Symbol.iterator]();
    await Promise.all(Array.from({ length: 8 }, async () => {
        for (let next = iterator.next(); !next.done; next = iterator.next())
            await (0, exports.deleteStoreArt)(next.value);
    }));
}
const deleteAllStoreArt = (item) => deleteStoreArtPaths(Object.keys(item.data.assets ?? {}).map((slot) => (0, exports.artPath)(item, slot)));
exports.deleteAllStoreArt = deleteAllStoreArt;
/** Deletes pack art with one concurrency budget for the entire pack. */
function deleteStorePackArt(pack, items) {
    function* paths() {
        yield `${pack.id}/banner`;
        yield `${pack.id}/logo`;
        for (const item of items)
            for (const slot of Object.keys(item.data.assets ?? {}))
                yield (0, exports.artPath)(item, slot);
    }
    return deleteStoreArtPaths(paths());
}
const previewUrl = (item, slot) => {
    const hash = item.data.assets?.[slot];
    return hash ? `/media/v1/collectibles-shop/${(0, exports.artPath)(item, slot)}?v=${hash}` : null;
};
function serializeStoreItem(item) {
    const art = {};
    switch (item.type) {
        case util_1.CollectibleItemType.AVATAR_DECORATION:
            art.image = previewUrl(item, "animated") ?? previewUrl(item, "static");
            break;
        case util_1.CollectibleItemType.NAMEPLATE:
            art.static = previewUrl(item, "static");
            art.motion = previewUrl(item, "video") ?? previewUrl(item, "animated");
            break;
        case util_1.CollectibleItemType.PROFILE_EFFECT:
            art.effect = previewUrl(item, "effect");
            art.thumbnail = previewUrl(item, "thumbnail");
            art.reduced = previewUrl(item, "reduced");
            break;
        case util_1.CollectibleItemType.PROFILE_FRAME:
            for (const slot of FRAME_SLOTS) {
                const layer = item.data.layers?.find((x) => `${x.order}_${x.anchor}` === slot);
                art[slot] = layer ? previewUrl(item, `layer:${layer.id}`) : null;
            }
            break;
        default:
            break;
    }
    return {
        id: item.id,
        pack_id: item.pack_id,
        type: item.type,
        name: item.name,
        summary: item.summary,
        label: item.label,
        palette: item.data.palette ?? null,
        duration: item.data.duration ?? null,
        loop: item.data.loop ?? true,
        overflow_top: item.data.overflow_top ?? null,
        overflow_bottom: item.data.overflow_bottom ?? null,
        position: item.position,
        art,
        complete: (0, exports.storeItemComplete)(item),
    };
}
/** Group and sort once when serializing a collection of packs. */
function groupStoreItems(items) {
    const grouped = new Map();
    for (const item of items) {
        const packId = item.pack_id;
        const siblings = grouped.get(packId);
        if (siblings)
            siblings.push(item);
        else
            grouped.set(packId, [item]);
    }
    for (const siblings of grouped.values())
        siblings.sort(exports.sortStoreByPosition);
    return grouped;
}
const serializeStorePack = (pack, items = []) => ({
    id: pack.id,
    name: pack.name,
    summary: pack.summary,
    position: pack.position,
    banner: pack.banner_hash ? `/media/v1/collectibles-shop/${pack.id}/banner?v=${pack.banner_hash}` : null,
    logo: pack.logo_hash ? `/media/v1/collectibles-shop/${pack.id}/logo?v=${pack.logo_hash}` : null,
    created_at: pack.created_at,
    items: (items instanceof Map ? (items.get(pack.id) ?? []) : items.filter((item) => item.pack_id === pack.id).sort(exports.sortStoreByPosition)).map(serializeStoreItem),
});
exports.serializeStorePack = serializeStorePack;
/** Sets an item's type-specific settings from a create or update body. */
function applyStoreItemSettings(item, body) {
    if (body.palette !== undefined) {
        if (!exports.NAMEPLATE_PALETTES.includes(body.palette))
            throw new HTTPError_1.HTTPError(`palette must be one of ${exports.NAMEPLATE_PALETTES.join(", ")}`, 400);
        item.data.palette = body.palette;
    }
    if (body.duration !== undefined)
        item.data.duration = body.duration;
    if (body.loop !== undefined)
        item.data.loop = body.loop;
    if (body.overflow_top !== undefined)
        item.data.overflow_top = body.overflow_top;
    if (body.overflow_bottom !== undefined)
        item.data.overflow_bottom = body.overflow_bottom;
}
async function clearStoreSelections(manager, skuIds) {
    if (!skuIds.length)
        return;
    if ((0, Sql_1.isSqlite)()) {
        for (const sku of skuIds)
            await manager.query('INSERT INTO "store_item_deletions" (sku_id) VALUES ($1) ON CONFLICT DO NOTHING', [sku]);
        for (const table of ["users", "members"]) {
            await manager.query(`UPDATE "${table}" SET
                avatar_decoration_data = CASE WHEN ${(0, Sql_1.sqlArrayIncludes)("avatar_decoration_data ->> 'sku_id'", "$1")} THEN NULL ELSE avatar_decoration_data END,
                collectibles = CASE WHEN ${(0, Sql_1.sqlArrayIncludes)("collectibles -> 'nameplate' ->> 'sku_id'", "$1")} THEN json_set(collectibles, '$.nameplate', NULL) ELSE collectibles END,
                profile_collectibles = CASE WHEN json_type(profile_collectibles) = 'array' THEN
                    (SELECT json_group_array(json(value)) FROM json_each(profile_collectibles) WHERE (${(0, Sql_1.sqlArrayIncludes)("value ->> 'sku_id'", "$1")}) IS NOT TRUE)
                    ELSE profile_collectibles END
                WHERE ${(0, Sql_1.sqlArrayIncludes)("avatar_decoration_data ->> 'sku_id'", "$1")}
                    OR ${(0, Sql_1.sqlArrayIncludes)("collectibles -> 'nameplate' ->> 'sku_id'", "$1")}
                    OR EXISTS (SELECT 1 FROM json_each(CASE WHEN json_type(profile_collectibles) = 'array' THEN profile_collectibles ELSE '[]' END) entry WHERE ${(0, Sql_1.sqlArrayIncludes)("entry.value ->> 'sku_id'", "$1")})`, [skuIds]);
        }
        return;
    }
    await manager.query(`INSERT INTO "store_item_deletions" (sku_id) SELECT unnest($1::text[]) ON CONFLICT (sku_id) DO NOTHING`, [skuIds]);
    const profileItems = "CASE WHEN jsonb_typeof(profile_collectibles) = 'array' THEN profile_collectibles ELSE '[]'::jsonb END";
    for (const table of ["users", "members"])
        await manager.query(`UPDATE "${table}" SET
                avatar_decoration_data = CASE WHEN ${(0, Sql_1.sqlArrayIncludes)("avatar_decoration_data ->> 'sku_id'", "$1")} THEN NULL ELSE avatar_decoration_data END,
                collectibles = CASE WHEN ${(0, Sql_1.sqlArrayIncludes)("collectibles -> 'nameplate' ->> 'sku_id'", "$1")} THEN jsonb_set(collectibles, '{nameplate}', 'null'::jsonb, false) ELSE collectibles END,
                profile_collectibles = CASE WHEN EXISTS (SELECT 1 FROM jsonb_array_elements(${profileItems}) AS entry WHERE ${(0, Sql_1.sqlArrayIncludes)("entry ->> 'sku_id'", "$1")})
                    THEN COALESCE((SELECT jsonb_agg(entry ORDER BY position) FROM jsonb_array_elements(${profileItems}) WITH ORDINALITY AS entries(entry, position)
                        WHERE (${(0, Sql_1.sqlArrayIncludes)("entry ->> 'sku_id'", "$1")}) IS NOT TRUE), '[]'::jsonb) ELSE profile_collectibles END
             WHERE ${(0, Sql_1.sqlArrayIncludes)("avatar_decoration_data ->> 'sku_id'", "$1")}
                OR ${(0, Sql_1.sqlArrayIncludes)("collectibles -> 'nameplate' ->> 'sku_id'", "$1")}
                OR EXISTS (SELECT 1 FROM jsonb_array_elements(${profileItems}) AS entry WHERE ${(0, Sql_1.sqlArrayIncludes)("entry ->> 'sku_id'", "$1")})`, [skuIds]);
}
//# sourceMappingURL=store.js.map