"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const HTTPError_1 = require("lambert-server/HTTPError");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const schemas_1 = require("@spacebar/schemas");
const util_1 = require("@spacebar/api/util");
const index_1 = require("./index");
const router = (0, express_1.Router)({ mergeParams: true });
const findViolation = async (req) => {
    if (req.params.user_id === req.user_id)
        throw new HTTPError_1.HTTPError("You can't change your own violations", 403);
    await (0, util_1.assertCanActOnUser)(req, req.params.user_id);
    return database_1.UserViolation.findOneOrFail({
        where: { id: req.params.violation_id, user_id: req.params.user_id },
    });
};
router.patch("/", (0, middlewares_1.route)({
    right: "MODERATE_USERS",
    spacebarOnly: true,
    requestBody: "AdminViolationUpdateSchema",
    description: "Resolve an appeal on a violation or change when it expires",
}), async (req, res) => {
    const body = req.body;
    const violation = await findViolation(req);
    // deciding a pending appeal tells the user and updates the staff reviews; anything else just records it
    if (body.appeal_status != null && (await (0, util_1.resolveAppeal)(violation, body.appeal_status === schemas_1.AppealStatusValue.CLASSIFICATION_INVALIDATED, req.user_id))) {
        /* resolved and saved */
    }
    else if (body.appeal_status !== undefined)
        violation.appeal_status = body.appeal_status;
    if (body.expires_at !== undefined) {
        const expires = new Date(body.expires_at);
        if (isNaN(expires.getTime()))
            throw new HTTPError_1.HTTPError("expires_at must be an ISO timestamp", 400);
        violation.expires_at = expires;
    }
    await violation.save();
    res.json(await (0, index_1.describeStanding)(violation.user_id));
});
router.delete("/", (0, middlewares_1.route)({ right: "MODERATE_USERS", spacebarOnly: true, description: "Remove a violation entirely" }), async (req, res) => {
    const violation = await findViolation(req);
    await database_1.UserViolation.delete({ id: violation.id });
    res.json(await (0, index_1.describeStanding)(violation.user_id));
});
exports.default = router;
//# sourceMappingURL=#violation_id.js.map