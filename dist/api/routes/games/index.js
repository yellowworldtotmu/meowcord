"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const middlewares_1 = require("@spacebar/api/middlewares");
const util_1 = require("@spacebar/api/util");
const express_1 = require("express");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({ responses: { 200: {} } }), async (req, res) => {
    const { game_ids } = req.query;
    const ids = [game_ids]
        .flat()
        .flatMap((x) => (typeof x === "string" ? x.split(",") : []))
        .slice(0, 100);
    const { byId } = await util_1.DetectableGames.load();
    res.json(ids.flatMap((id) => (byId.has(id) ? [util_1.DetectableGames.toGame(byId.get(id))] : [])));
});
exports.default = router;
//# sourceMappingURL=index.js.map