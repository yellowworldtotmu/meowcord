"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const middlewares_1 = require("@spacebar/api/middlewares");
const util_1 = require("@spacebar/api/util");
const util_2 = require("@spacebar/util");
const express_1 = require("express");
const router = (0, express_1.Router)({ mergeParams: true });
router.post("/", (0, middlewares_1.route)({}), async (req, res) => {
    const code = String(req.body?.code ?? "");
    const token = util_1.EmailChange.verifyCode(req.user_id, code);
    if (!token)
        throw (0, util_2.FieldErrors)({
            code: { code: "INVALID_EMAIL_VERIFICATION_CODE", message: "Invalid verification code" },
        });
    res.json({ token });
});
exports.default = router;
//# sourceMappingURL=verify-code.js.map