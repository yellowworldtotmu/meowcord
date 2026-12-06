"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const HTTPError_1 = require("lambert-server/HTTPError");
const middlewares_1 = require("@spacebar/api/middlewares");
const federationMoves_1 = require("@spacebar/api/util/utility/federationMoves");
const router = (0, express_1.Router)({ mergeParams: true });
router.post("/", (0, middlewares_1.route)({
    right: "OPERATOR",
    spacebarOnly: true,
    description: "Apply a move this instance couldn't confirm by itself, such as one where the instance changed its key, or run a move that stopped again. A move refused because the new id belongs to this instance or the registry still lists the old id stays refused.",
}), async (req, res) => {
    const move = await (0, federationMoves_1.applyMoveManually)(req.params.move_id);
    if (!move)
        throw new HTTPError_1.HTTPError("Unknown move", 404);
    if (move.status === "refused")
        throw new HTTPError_1.HTTPError(move.detail ?? "This move can't be applied", 409);
    res.json((await (0, federationMoves_1.listMoves)()).find((entry) => entry.id === move.id) ?? null);
});
exports.default = router;
//# sourceMappingURL=#move_id.js.map