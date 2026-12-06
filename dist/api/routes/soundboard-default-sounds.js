"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const util_1 = require("@spacebar/api/util");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({ responses: { 200: {} } }), (req, res) => {
    res.json(util_1.DEFAULT_SOUNDBOARD_SOUNDS);
});
exports.default = router;
//# sourceMappingURL=soundboard-default-sounds.js.map