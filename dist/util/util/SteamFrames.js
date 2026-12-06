"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.steamFrameRecency = exports.steamFrameArtUrl = exports.steamFrameByAsset = exports.steamFrameBySku = exports.isSteamSku = exports.steamFrameAsset = exports.steamFrameSku = exports.STEAM_FRAMES_FILE = exports.STEAM_ART_PATH = exports.STEAM_ART_ORIGIN = exports.STEAM_CATEGORY_SKU = exports.STEAM_SKU_BASE = void 0;
exports.indexSteamFrames = indexSteamFrames;
exports.steamFrameCategory = steamFrameCategory;
const tslib_1 = require("tslib");
const node_crypto_1 = tslib_1.__importDefault(require("node:crypto"));
const node_fs_1 = require("node:fs");
const node_path_1 = tslib_1.__importDefault(require("node:path"));
const Constants_1 = require("./Constants");
exports.STEAM_SKU_BASE = 8000000000000000000n;
exports.STEAM_CATEGORY_SKU = exports.STEAM_SKU_BASE.toString();
exports.STEAM_ART_ORIGIN = "https://shared.fastly.steamstatic.com";
exports.STEAM_ART_PATH = "/community_assets/images/items/";
exports.STEAM_FRAMES_FILE = node_path_1.default.join(Constants_1.ASSETS_FOLDER, "steam-frames.json");
const STEAM_BANNER = "/assets/steam-frames/banner.svg";
const SNOWFLAKE_EPOCH = 1420070400000;
const IMAGE = /^[0-9a-f]{40}\.(?:png|apng|jpg|gif)$/;
const STYLES = {
    background_colors: [1779768, 2770782],
    button_colors: [1744895, 1744895],
    confetti_colors: [6733044, 1744895, 13158600, 2770782, 16777215],
};
const FREE = { country_prices: { country_code: "US", prices: [{ amount: 0, currency: "usd", exponent: 2 }] } };
const steamFrameSku = (defid) => (exports.STEAM_SKU_BASE + BigInt(defid)).toString();
exports.steamFrameSku = steamFrameSku;
const steamFrameAsset = (frame) => `${frame.animated ? "a_" : ""}${node_crypto_1.default.createHash("md5").update(`${frame.appid}/${frame.image}/${frame.still}`).digest("hex")}`;
exports.steamFrameAsset = steamFrameAsset;
const valid = (frame) => !!frame &&
    Number.isSafeInteger(frame.defid) &&
    frame.defid > 0 &&
    Number.isSafeInteger(frame.appid) &&
    frame.appid > 0 &&
    typeof frame.name === "string" &&
    !!frame.name &&
    IMAGE.test(frame.image) &&
    IMAGE.test(frame.still);
function indexSteamFrames(catalog) {
    const frames = [];
    const bySku = new Map();
    const byAsset = new Map();
    for (const record of Array.isArray(catalog?.frames) ? catalog.frames : []) {
        if (!valid(record))
            continue;
        const frame = {
            ...record,
            animated: record.animated === true,
            sku_id: (0, exports.steamFrameSku)(record.defid),
            asset: (0, exports.steamFrameAsset)({ ...record, animated: record.animated === true }),
            app: catalog.apps?.[record.appid] ?? "Steam",
        };
        if (bySku.has(frame.sku_id))
            continue;
        frames.push(frame);
        bySku.set(frame.sku_id, frame);
        byAsset.set(frame.asset, frame);
    }
    frames.sort((a, b) => b.created - a.created || b.defid - a.defid);
    return { frames, bySku, byAsset };
}
let index;
const load = () => {
    if (index)
        return index;
    try {
        index = indexSteamFrames(JSON.parse((0, node_fs_1.readFileSync)(exports.STEAM_FRAMES_FILE, "utf8")));
    }
    catch (error) {
        console.error("[SteamFrames] could not load steam-frames.json", error);
        index = indexSteamFrames({ apps: {}, frames: [] });
    }
    return index;
};
const isSteamSku = (sku) => /^\d{19}$/.test(sku) && BigInt(sku) > exports.STEAM_SKU_BASE && BigInt(sku) < exports.STEAM_SKU_BASE + 1000000000000n;
exports.isSteamSku = isSteamSku;
const steamFrameBySku = (sku) => ((0, exports.isSteamSku)(sku) ? load().bySku.get(sku) : undefined);
exports.steamFrameBySku = steamFrameBySku;
const steamFrameByAsset = (asset) => load().byAsset.get(asset.replace(/\.(?:png|gif|webp)$/, ""));
exports.steamFrameByAsset = steamFrameByAsset;
const steamFrameArtUrl = (frame, slot) => `${exports.STEAM_ART_ORIGIN}${exports.STEAM_ART_PATH}${frame.appid}/${slot === "animated" ? frame.image : frame.still}`;
exports.steamFrameArtUrl = steamFrameArtUrl;
const steamFrameRecency = (sku) => {
    const frame = (0, exports.steamFrameBySku)(sku);
    return frame ? BigInt(Math.max(0, frame.created * 1000 - SNOWFLAKE_EPOCH)) << 22n : undefined;
};
exports.steamFrameRecency = steamFrameRecency;
function steamFrameCategory(frames = load().frames) {
    const products = frames.map((frame) => ({
        sku_id: frame.sku_id,
        store_listing_id: frame.sku_id,
        name: frame.name,
        summary: frame.description ? `${frame.app}. ${frame.description}` : `An avatar frame from ${frame.app}.`,
        styles: STYLES,
        preview_assets: null,
        items: [{ type: 0, sku_id: frame.sku_id, asset: frame.asset, label: `${frame.name}, an avatar frame from ${frame.app}` }],
        type: 0,
        premium_type: 2,
        hide_badge: true,
        unpublished_at: null,
        category_sku_id: exports.STEAM_CATEGORY_SKU,
        prices: { "0": FREE, "4": FREE },
        google_sku_ids: {},
        is_first_party: true,
        steam_app: frame.app,
    }));
    return {
        sku_id: exports.STEAM_CATEGORY_SKU,
        name: "Steam",
        summary: "Avatar frames from the Steam Points Shop.",
        store_listing_id: exports.STEAM_CATEGORY_SKU,
        styles: STYLES,
        hero_ranking: products.slice(0, 20).map((product) => product.sku_id),
        products,
        hero_banner_url: STEAM_BANNER,
        catalog_banner_url: STEAM_BANNER,
        featured_block_url: STEAM_BANNER,
        mobile_banner_url: STEAM_BANNER,
        logo_url: "/assets/steam-frames/logo.svg",
        hero_logo_url: "/assets/steam-frames/logo.svg",
        pdp_bg_url: null,
        mobile_bg_url: null,
        unpublished_at: null,
    };
}
//# sourceMappingURL=SteamFrames.js.map