"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const middlewares_1 = require("@spacebar/api/middlewares");
const prideBadgeSelection_1 = require("@spacebar/api/util/utility/prideBadgeSelection");
const express_1 = require("express");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({ responses: { 200: {} }, authentication: "never", spacebarOnly: true }), (req, res) => {
    res.set("Cache-Control", "public, max-age=300").json((0, prideBadgeSelection_1.publicPrideBadges)());
});
exports.default = router;
//# sourceMappingURL=pride-badges.js.map