"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.grantCollectible = exports.listCollectiblePurchases = void 0;
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const listCollectiblePurchases = async (user_id) => {
    const purchases = await database_1.CollectiblePurchase.find({
        where: { user_id },
        order: { purchased_at: "DESC" },
    });
    const owned = await Promise.all(purchases.map(async ({ sku_id, purchased_at }) => {
        const product = await util_1.Collectibles.product(sku_id);
        if (!product || product.type === util_1.CollectibleItemType.BUNDLE || product.type === util_1.CollectibleItemType.VARIANTS_GROUP)
            return undefined;
        return {
            ...product,
            purchased_at: purchased_at.toISOString(),
            purchase_type: 0,
            expires_at: null,
        };
    }));
    return owned.filter((x) => x !== undefined);
};
exports.listCollectiblePurchases = listCollectiblePurchases;
const grantCollectible = async (user_id, sku_id) => {
    const sku_ids = await util_1.Collectibles.grantable(sku_id);
    if (!sku_ids.length)
        throw util_1.DiscordApiErrors.UNKNOWN_SKU;
    const purchased_at = new Date();
    await database_1.CollectiblePurchase.createQueryBuilder()
        .insert()
        .values(sku_ids.map((sku) => ({ user_id, sku_id: sku, purchased_at })))
        .orIgnore()
        .execute();
    return (0, exports.listCollectiblePurchases)(user_id);
};
exports.grantCollectible = grantCollectible;
//# sourceMappingURL=collectiblePurchases.js.map