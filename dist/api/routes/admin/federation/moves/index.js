"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const federationMoves_1 = require("@spacebar/api/util/utility/federationMoves");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({
    right: "OPERATOR",
    spacebarOnly: true,
    description: "Instance moves this instance learned of, from the registry or from the moved instance, with their state and what each one rewrote, and this instance's own previous ids and move statements.",
}), async (req, res) => {
    res.json({ moves: await (0, federationMoves_1.listMoves)(), own: (0, federationMoves_1.ownMoveSummary)() });
});
exports.default = router;
//# sourceMappingURL=index.js.map