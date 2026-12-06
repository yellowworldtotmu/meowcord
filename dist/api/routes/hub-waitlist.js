"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const middlewares_1 = require("@spacebar/api/middlewares");
const express_1 = require("express");
const router = (0, express_1.Router)({ mergeParams: true });
router.post("/signup", (0, middlewares_1.route)({
    requestBody: "HubWaitlistSignupSchema",
    responses: {
        200: {
            body: "HubWaitlistSignupResponse",
        },
        400: {
            body: "APIErrorResponse",
        },
    },
}), (req, res) => {
    const { email, school } = req.body;
    res.json({
        email,
        email_domain: email.split("@")[1],
        school,
        user_id: req.user_id,
    });
});
exports.default = router;
//# sourceMappingURL=hub-waitlist.js.map