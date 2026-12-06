"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const middlewares_1 = require("@spacebar/api/middlewares");
const express_1 = require("express");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({
    responses: {
        200: {
            body: "ApplicationEntitlementsResponse",
        },
    },
}), (req, res) => {
    // TODO:
    //const { exclude_consumed } = req.query;
    res.status(200).send([]);
});
exports.default = router;
//# sourceMappingURL=entitlements.js.map