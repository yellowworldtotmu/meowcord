"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const util_2 = require("@spacebar/api/util");
const router = (0, express_1.Router)({ mergeParams: true });
const COUNTED_TYPES = [util_1.CollectibleItemType.AVATAR_DECORATION, util_1.CollectibleItemType.PROFILE_EFFECT, util_1.CollectibleItemType.NAMEPLATE, util_1.CollectibleItemType.PROFILE_FRAME];
router.get("/", (0, middlewares_1.route)({
    right: "OPERATOR",
    spacebarOnly: true,
    description: "The store's own packs and items, and the mirrored discord packs with whether each is in the shop",
}), async (req, res) => {
    const [packs, items, hidden, builtin] = await Promise.all([database_1.StorePack.find(), database_1.StoreItem.find(), database_1.StoreHiddenPack.find(), util_1.Collectibles.builtinCategories()]);
    const grouped = (0, util_2.groupStoreItems)(items);
    const hiddenSkus = new Set(hidden.filter((x) => x.hidden !== false).map((x) => x.sku_id));
    res.json({
        packs: packs.sort(util_2.sortStoreByPosition).map((pack) => (0, util_2.serializeStorePack)(pack, grouped)),
        builtin: builtin
            .filter((category) => category.products.length)
            .map((category) => ({
            sku_id: category.sku_id,
            name: category.name,
            summary: category.summary ?? "",
            position: category.position ?? 0,
            customized: category.customized ?? false,
            logo: category.logo_url ?? null,
            banner: category.catalog_banner_url ?? category.hero_banner_url ?? null,
            // counted by what's in them, bundles included
            items: category.products.reduce((sum, product) => sum + (product.items ?? []).filter((item) => COUNTED_TYPES.includes(item.type)).length, 0),
            hidden: hiddenSkus.has(category.sku_id),
        })),
        palettes: util_2.NAMEPLATE_PALETTES,
        sizes: {
            effect: { width: util_2.EFFECT_WIDTH, height: util_2.EFFECT_HEIGHT },
            frame: {
                width: util_2.FRAME_INNER_WIDTH + util_2.FRAME_OVERFLOW_HORIZONTAL * 2,
                inner_width: util_2.FRAME_INNER_WIDTH,
            },
        },
    });
});
exports.default = router;
//# sourceMappingURL=index.js.map