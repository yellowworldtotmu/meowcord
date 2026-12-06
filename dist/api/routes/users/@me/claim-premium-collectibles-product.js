"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const middlewares_1 = require("@spacebar/api/middlewares");
const util_1 = require("@spacebar/api/util");
const util_2 = require("@spacebar/util");
const express_1 = require("express");
const router = (0, express_1.Router)({ mergeParams: true });
router.put("/", (0, middlewares_1.route)({}), async (req, res) => {
    const { sku_id } = (req.body ?? {});
    if (typeof sku_id !== "string")
        throw util_2.DiscordApiErrors.UNKNOWN_SKU;
    res.json(await (0, util_1.grantCollectible)(req.user_id, sku_id));
});
exports.default = router;
//# sourceMappingURL=claim-premium-collectibles-product.js.map