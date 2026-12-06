"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const router = (0, express_1.Router)({ mergeParams: true });
router.post("/", (0, middlewares_1.route)({}), (req, res) => {
    res.sendStatus(204);
});
exports.default = router;
//# sourceMappingURL=meaningfully-online.js.map