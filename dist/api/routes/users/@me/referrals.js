"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/eligibility", (0, middlewares_1.route)({}), (req, res) => {
    res.json({
        referrals_remaining: 0,
        sent_user_ids: [],
        refresh_at: null,
        recipient_status: {},
        has_eligible_friends: false,
    });
});
exports.default = router;
//# sourceMappingURL=referrals.js.map