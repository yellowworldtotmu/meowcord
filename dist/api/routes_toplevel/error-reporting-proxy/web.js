"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const router = (0, express_1.Router)({ mergeParams: true });
router.post("/", (0, middlewares_1.route)({ authentication: "never" }), (req, res) => {
    res.sendStatus(200);
});
exports.default = router;
//# sourceMappingURL=web.js.map