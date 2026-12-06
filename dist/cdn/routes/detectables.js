"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const router = (0, express_1.Router)({ mergeParams: true });
router.get(["/games-v1.json", "/non-games-v1.json"], (req, res) => {
    res.set("Cache-Control", "public, max-age=86400").json([]);
});
exports.default = router;
//# sourceMappingURL=detectables.js.map