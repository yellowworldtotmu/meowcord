"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const middlewares_1 = require("@spacebar/api/middlewares");
const remoteCollectibles_1 = require("@spacebar/api/util/utility/remoteCollectibles");
const util_1 = require("@spacebar/util");
const express_1 = require("express");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({}), async (req, res) => {
    const sku_id = req.params.sku_id;
    const product = (await util_1.Collectibles.product(sku_id)) ?? (await (0, remoteCollectibles_1.remoteCollectibleProduct)(sku_id));
    if (!product)
        throw util_1.DiscordApiErrors.UNKNOWN_SKU;
    res.json(product);
});
exports.default = router;
//# sourceMappingURL=#sku_id.js.map