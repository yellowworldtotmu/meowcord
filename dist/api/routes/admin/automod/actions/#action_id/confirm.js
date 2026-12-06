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
    description: "Mark an automod action as correct so it leaves the review queue and counts as a confirmed hit. Confirming a signup hold rejects the account.",
}), async (req, res) => {
    const entry = await database_1.AutomodAction.findOne({ where: { id: req.params.action_id } });
    if (!entry)
        throw new HTTPError_1.HTTPError("Unknown automod action", 404);
    if (entry.reversed)
        throw new HTTPError_1.HTTPError("This action was already undone", 400);
    if (entry.confirmed_at)
        throw new HTTPError_1.HTTPError("This action was already confirmed", 400);
    if (entry.user_id && entry.action === "hold" && entry.user_id !== req.user_id) {
        const held = await database_1.User.update({ id: entry.user_id, join_status: "pending" }, { join_status: "rejected" });
        if (held.affected)
            await (0, util_1.revokeUserSessions)(entry.user_id, "Account not approved");
    }
    await database_1.AutomodAction.update({ id: entry.id }, { confirmed_at: new Date(), confirmed_by: req.user_id });
    res.sendStatus(204);
});
exports.default = router;
//# sourceMappingURL=confirm.js.map