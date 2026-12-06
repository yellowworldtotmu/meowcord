"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const express_1 = require("express");
const schemas_1 = require("@spacebar/schemas");
const util_1 = require("@spacebar/api/util");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({
    responses: {
        200: {
            body: "AccountStandingResponse",
        },
        401: {
            body: "APIErrorResponse",
        },
    },
}), async (req, res) => {
    const user = await database_1.User.findOneOrFail({
        where: { id: req.user_id },
        select: {
            id: true,
            username: true,
            discriminator: true,
            disabled: true,
            account_standing: true,
            suspended_until: true,
        },
    });
    const violations = await (0, util_1.getUserViolations)(user.id);
    res.send({
        classifications: violations.map(util_1.toClassification),
        guild_classifications: [],
        account_standing: {
            state: (0, util_1.accountStanding)(user, violations),
        },
        is_dsa_eligible: true,
        username: user.username,
        discriminator: user.discriminator,
        is_appeal_eligible: true,
        appeal_eligibility: [schemas_1.AppealEligibility.DSA_ELIGIBLE, schemas_1.AppealEligibility.IN_APP_ELIGIBLE, schemas_1.AppealEligibility.AGE_VERIFY_ELIGIBLE],
    });
});
exports.default = router;
//# sourceMappingURL=index.js.map