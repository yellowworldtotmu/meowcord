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
    requestBody: "AdminAutomodAppealDecisionSchema",
    description: "Decide an appeal. `accept` lifts the restriction, marks the automod action behind it as a false positive and overturns its violation. `deny` keeps the restriction. The user sees the decision the next time they open the appeal page.",
}), async (req, res) => {
    const { decision } = req.body;
    const appeal = await database_1.AutomodAppeal.findOne({ where: { id: req.params.appeal_id } });
    if (!appeal)
        throw new HTTPError_1.HTTPError("Unknown appeal", 404);
    if (appeal.status !== "pending")
        throw new HTTPError_1.HTTPError("This appeal was already decided", 400);
    if (appeal.user_id === req.user_id)
        throw new HTTPError_1.HTTPError("You can't decide your own appeal", 403);
    if (!(await (0, util_1.resolveAutomodAppeal)(appeal, decision === "accept", req.user_id)))
        throw new HTTPError_1.HTTPError("This appeal was already decided", 400);
    res.sendStatus(204);
});
exports.default = router;
//# sourceMappingURL=index.js.map