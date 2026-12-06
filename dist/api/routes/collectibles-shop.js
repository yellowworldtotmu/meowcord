"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const middlewares_1 = require("@spacebar/api/middlewares");
const express_1 = require("express");
const util_1 = require("@spacebar/util");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({
    responses: {
        200: {
            body: "CollectiblesShopResponse",
        },
        204: {},
    },
}), async (req, res) => {
    res.json(await util_1.Collectibles.shop());
});
exports.default = router;
//# sourceMappingURL=collectibles-shop.js.map