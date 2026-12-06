"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const middlewares_1 = require("@spacebar/api/middlewares");
const express_1 = require("express");
const router = (0, express_1.Router)({ mergeParams: true });
router.post("/", (0, middlewares_1.route)({
    responses: {
        204: {},
    },
    authentication: "never",
}), (req, res) => {
    // TODO:
    res.sendStatus(204);
});
exports.default = router;
//# sourceMappingURL=science.js.map