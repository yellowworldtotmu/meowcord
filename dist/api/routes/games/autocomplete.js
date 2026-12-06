"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const middlewares_1 = require("@spacebar/api/middlewares");
const util_1 = require("@spacebar/api/util");
const express_1 = require("express");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({ responses: { 200: {} } }), async (req, res) => {
    const q = typeof req.query.q === "string" ? req.query.q.slice(0, 100) : "";
    const games = await util_1.DetectableGames.search(q);
    res.json(games.map((game) => ({
        id: game.id,
        name: game.name,
        icon: game.icon_hash ?? null,
        platform_availability: [],
    })));
});
exports.default = router;
//# sourceMappingURL=autocomplete.js.map