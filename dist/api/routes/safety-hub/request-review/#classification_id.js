"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const HTTPError_1 = require("lambert-server/HTTPError");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/api/util");
const router = (0, express_1.Router)({ mergeParams: true });
// a user appealing one of their violations. The client sends PUT { signal, user_input }: signal is the reason they
// picked (0 didn't break the rules, 1 too strict, 2 disagree with the penalty, 3 something else)
const appeal = async (req, res) => {
    const violation = await database_1.UserViolation.findOne({
        where: { id: req.params.classification_id, user_id: req.user_id },
    });
    if (!violation)
        throw new HTTPError_1.HTTPError("Unknown violation", 404);
    if (violation.appeal_status != null)
        throw new HTTPError_1.HTTPError("This violation has already been appealed", 400);
    const signal = Number.isInteger(req.body?.signal) && req.body.signal >= 0 && req.body.signal <= 3 ? req.body.signal : null;
    const userInput = typeof req.body?.user_input === "string" ? req.body.user_input : null;
    await (0, util_1.requestAppeal)(violation, signal, userInput);
    res.sendStatus(204);
};
const options = (0, middlewares_1.route)({
    responses: { 204: {}, 400: { body: "APIErrorResponse" }, 404: { body: "APIErrorResponse" } },
});
router.put("/", options, appeal);
router.post("/", options, appeal);
exports.default = router;
//# sourceMappingURL=#classification_id.js.map