"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const middlewares_1 = require("@spacebar/api/middlewares");
const util_1 = require("@spacebar/api/util");
const express_1 = require("express");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({ responses: { 200: {} } }), async (req, res) => {
    res.json({ suggested_games: await util_1.DetectableGames.suggested(), suggested_wishlist_games: [] });
});
exports.default = router;
//# sourceMappingURL=suggested-games.js.map