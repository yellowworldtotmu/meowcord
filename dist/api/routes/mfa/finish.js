"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const util_1 = require("@spacebar/api/util");
const router = (0, express_1.Router)({ mergeParams: true });
router.post("/", (0, middlewares_1.route)({ spacebarOnly: false }), async (req, res) => {
    const { ticket, mfa_type, data } = req.body;
    const decoded = (0, util_1.readTicket)(ticket, "mfa");
    if (!decoded?.uid || decoded.uid !== req.user_id)
        throw (0, util_1.MfaInvalidTicket)();
    if (!mfa_type || !(await (0, util_1.guardedMfaAttempt)(ticket, () => (0, util_1.verifyMfaMethod)(decoded.uid, mfa_type, data, decoded)))) {
        if (mfa_type === "password")
            return res.status(400).json({
                message: "Password does not match.",
                code: 50035,
                errors: {
                    data: {
                        _errors: [{ code: "PASSWORD_DOES_NOT_MATCH", message: "Password does not match." }],
                    },
                },
            });
        throw (0, util_1.MfaInvalidCode)();
    }
    res.json({ token: (0, util_1.issueRecentMfa)(res, decoded.uid) });
});
exports.default = router;
//# sourceMappingURL=finish.js.map