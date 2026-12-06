"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const node_crypto_1 = require("node:crypto");
const middlewares_1 = require("@spacebar/api/middlewares");
const util_1 = require("@spacebar/util");
const router = (0, express_1.Router)({ mergeParams: true });
let cached;
router.get("/", (0, middlewares_1.route)({
    right: "VIEW_USERS",
    spacebarOnly: true,
    description: "Compact local catalog for choosing profile cosmetics in the admin dashboard",
}), async (req, res) => {
    const snapshot = await util_1.Collectibles.get();
    if (cached?.snapshot === snapshot) {
        res.set({ "Cache-Control": "private, no-cache", ETag: cached.etag }).type("json").send(cached.body);
        return;
    }
    const items = new Map();
    const visit = (product, pack) => {
        for (const item of product.items ?? [])
            items.set(item.sku_id, {
                sku_id: item.sku_id,
                name: product.name,
                type: item.type,
                asset: item.asset ?? null,
                pack,
            });
        for (const child of [...(product.bundled_products ?? []), ...(product.variants ?? [])])
            visit(child, pack);
    };
    const packs = new Map([...(snapshot.builtin ?? snapshot.categories), ...snapshot.categories].map((pack) => [pack.sku_id, pack]));
    for (const pack of packs.values())
        for (const product of pack.products)
            visit(product, pack.name);
    const body = JSON.stringify({ items: [...items.values()] });
    cached = { snapshot, body, etag: `"${(0, node_crypto_1.createHash)("sha256").update(body).digest("base64url")}"` };
    res.set({ "Cache-Control": "private, no-cache", ETag: cached.etag }).type("json").send(cached.body);
});
exports.default = router;
//# sourceMappingURL=catalog.js.map