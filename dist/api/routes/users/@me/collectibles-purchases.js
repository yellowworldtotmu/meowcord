"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const middlewares_1 = require("@spacebar/api/middlewares");
const util_1 = require("@spacebar/api/util");
const express_1 = require("express");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({
    responses: {
        200: {
        // body: "CollectiblesPurchasesResponse",
        },
        204: {},
        401: {
            body: "APIErrorResponse",
        },
        404: {
            body: "APIErrorResponse",
        },
    },
}), async (req, res) => {
    res.json(await (0, util_1.listCollectiblePurchases)(req.user_id));
});
exports.default = router;
//# sourceMappingURL=collectibles-purchases.js.map