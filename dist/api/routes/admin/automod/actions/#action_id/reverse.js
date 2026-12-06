"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const HTTPError_1 = require("lambert-server/HTTPError");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/api/util");
const router = (0, express_1.Router)({ mergeParams: true });
router.post("/", (0, middlewares_1.route)({
    right: "MODERATE_USERS",
    spacebarOnly: true,
    requestBody: "AdminAutomodReverseSchema",
    description: "Undo an automod action: lift the suspension it caused and overturn its violation. Deleted messages stay deleted. `not_a_match` also adds the matched word to the allow list.",
}), async (req, res) => {
    const { reversal } = req.body;
    const entry = await database_1.AutomodAction.findOne({ where: { id: req.params.action_id } });
    if (!entry)
        throw new HTTPError_1.HTTPError("Unknown automod action", 404);
    if (entry.reversed)
        throw new HTTPError_1.HTTPError("This action was already reversed", 400);
    if (entry.confirmed_at)
        throw new HTTPError_1.HTTPError("This action was confirmed, so it can't be undone from the review queue", 400);
    await (0, util_1.reverseAutomodAction)(entry, req.user_id, reversal);
    res.sendStatus(204);
});
exports.default = router;
//# sourceMappingURL=reverse.js.map