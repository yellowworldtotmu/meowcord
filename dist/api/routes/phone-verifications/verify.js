"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const util_1 = require("@spacebar/api/util");
const util_2 = require("@spacebar/util");
const router = (0, express_1.Router)({ mergeParams: true });
router.post("/", (0, middlewares_1.route)({ authentication: "optional", responses: { 200: {}, 400: { body: "APIErrorResponse" } } }), async (req, res) => {
    const { phone, code } = req.body;
    const token = util_1.PhoneVerification.verify(util_1.PhoneVerification.normalize(phone), code, req.user_id);
    if (!token)
        throw (0, util_2.FieldErrors)({
            code: { code: "INVALID_PHONE_VERIFICATION_CODE", message: "Invalid verification code" },
        });
    res.json({ token });
});
exports.default = router;
//# sourceMappingURL=verify.js.map