"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const middlewares_1 = require("@spacebar/api/middlewares");
const express_1 = require("express");
const router = (0, express_1.Router)({ mergeParams: true });
// Unsure what this endpoint does, it seems to only affect the visual style of the shop tab in home
router.get("/", (0, middlewares_1.route)({
    responses: {
        200: {
            body: "CollectiblesMarketingResponse",
        },
        204: {},
        401: {
            body: "APIErrorResponse",
        },
        404: {
            body: "APIErrorResponse",
        },
    },
}), (req, res) => {
    res.send({
        marketings: {},
    });
});
exports.default = router;
//# sourceMappingURL=collectibles-marketing.js.map