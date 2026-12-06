"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const tslib_1 = require("tslib");
const strict_1 = tslib_1.__importDefault(require("node:assert/strict"));
const node_test_1 = require("node:test");
const ExternalRequestConfiguration_1 = require("../config/types/ExternalRequestConfiguration");
const Decorations_1 = require("./federation/Decorations");
const SteamFrames_1 = require("./SteamFrames");
const image = (char) => `${char.repeat(40)}.png`;
(0, node_test_1.test)("steam frames get SKUs above every snowflake before 2075 and assets in discord's decoration format", () => {
    const { frames, bySku, byAsset } = (0, SteamFrames_1.indexSteamFrames)({
        apps: { 730: "Counter-Strike 2" },
        frames: [
            { defid: 2, appid: 730, name: "Still", animated: false, image: image("a"), still: image("a"), created: 1 },
            { defid: 1, appid: 99, name: "Moving", animated: true, image: image("b"), still: image("c"), created: 2 },
            { defid: 1, appid: 99, name: "Duplicate", animated: true, image: image("d"), still: image("d"), created: 3 },
            { defid: 3, appid: 99, name: "Bad", animated: true, image: "../x.png", still: image("c"), created: 4 },
        ],
    });
    strict_1.default.deepEqual(frames.map((x) => x.name), ["Moving", "Still"]);
    strict_1.default.equal(frames[0].sku_id, "8000000000000000001");
    strict_1.default.equal(frames[0].app, "Steam");
    strict_1.default.equal(frames[1].app, "Counter-Strike 2");
    strict_1.default.match(frames[0].asset, /^a_[0-9a-f]{32}$/);
    strict_1.default.match(frames[1].asset, /^[0-9a-f]{32}$/);
    strict_1.default.ok(frames.every((x) => Decorations_1.DECORATION_ASSET.test(x.asset)));
    strict_1.default.equal(bySku.get("8000000000000000002")?.name, "Still");
    strict_1.default.equal(byAsset.get(frames[0].asset)?.defid, 1);
    strict_1.default.equal((0, SteamFrames_1.indexSteamFrames)({ apps: {}, frames: [{ defid: 1, appid: 99, name: "Moving", animated: true, image: image("b"), still: image("c"), created: 9 }] }).frames[0].asset, frames[0].asset);
    strict_1.default.ok(Number(BigInt((0, SteamFrames_1.steamFrameSku)(1)) >> 22n) + 1420070400000 > Date.UTC(2075, 0, 1));
});
(0, node_test_1.test)("only SKUs in the steam range are steam SKUs", () => {
    strict_1.default.equal((0, SteamFrames_1.isSteamSku)("8000000000004104245"), true);
    strict_1.default.equal((0, SteamFrames_1.isSteamSku)(SteamFrames_1.STEAM_CATEGORY_SKU), false);
    strict_1.default.equal((0, SteamFrames_1.isSteamSku)("1287835633485877369"), false);
    strict_1.default.equal((0, SteamFrames_1.isSteamSku)("80000000000041042450"), false);
    strict_1.default.equal((0, SteamFrames_1.isSteamSku)("9000000000000000001"), false);
});
(0, node_test_1.test)("the committed catalog loads into one free category whose art the default policy fetches from steam", () => {
    const category = (0, SteamFrames_1.steamFrameCategory)();
    strict_1.default.equal(category.sku_id, SteamFrames_1.STEAM_CATEGORY_SKU);
    strict_1.default.ok(category.products.length > 1000);
    strict_1.default.equal(new Set(category.products.map((x) => x.items[0].asset)).size, category.products.length);
    strict_1.default.ok(category.products.every((x) => x.type === 0 && x.prices["0"].country_prices.prices[0].amount === 0 && x.items[0].sku_id === x.sku_id));
    const [product] = category.products;
    const frame = (0, SteamFrames_1.steamFrameBySku)(product.sku_id);
    strict_1.default.ok(frame);
    strict_1.default.equal((0, SteamFrames_1.steamFrameByAsset)(`${frame.asset}.png`)?.sku_id, frame.sku_id);
    strict_1.default.ok(((0, SteamFrames_1.steamFrameRecency)(product.sku_id) ?? 0n) < BigInt(product.sku_id));
    const policy = new ExternalRequestConfiguration_1.ExternalRequestConfiguration();
    for (const slot of ["animated", "static"]) {
        const url = (0, SteamFrames_1.steamFrameArtUrl)(frame, slot);
        strict_1.default.match(url, /^https:\/\/shared\.fastly\.steamstatic\.com\/community_assets\/images\/items\/\d+\/[0-9a-f]{40}\./);
        strict_1.default.equal((0, ExternalRequestConfiguration_1.allowsCdnUpstream)(policy, url), true);
        policy.steamAssetFallback = false;
        strict_1.default.equal((0, ExternalRequestConfiguration_1.allowsCdnUpstream)(policy, url), false);
        policy.steamAssetFallback = true;
    }
});
(0, node_test_1.test)("the steam switch only covers item art on steam's CDN", () => {
    const policy = Object.assign(new ExternalRequestConfiguration_1.ExternalRequestConfiguration(), { thirdParty: false, steamAssetFallback: true });
    for (const url of [
        "https://shared.fastly.steamstatic.com/community_assets/images/apps/730/header.jpg",
        "https://shared.fastly.steamstatic.com/community_assets/images/items/730/../x.png",
        "https://shared.fastly.steamstatic.com/community_assets/images/items/730/short.png",
        "http://shared.fastly.steamstatic.com/community_assets/images/items/730/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa.png",
        "https://steamcommunity.com/community_assets/images/items/730/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa.png",
    ])
        strict_1.default.equal((0, ExternalRequestConfiguration_1.allowsCdnUpstream)(policy, url), false, url);
});
//# sourceMappingURL=SteamFrames.test.js.map