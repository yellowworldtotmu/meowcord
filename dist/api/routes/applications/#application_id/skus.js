"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const middlewares_1 = require("@spacebar/api/middlewares");
const express_1 = require("express");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({
    responses: {
        200: {
            body: "ApplicationSkusResponse",
        },
    },
}), (req, res) => {
    res.json([]).status(200);
});
exports.default = router;
//# sourceMappingURL=skus.js.map