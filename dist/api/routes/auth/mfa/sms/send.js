"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const util_1 = require("@spacebar/api/util");
const router = (0, express_1.Router)({ mergeParams: true });
router.post("/", (0, middlewares_1.route)({ authentication: "never", spacebarOnly: false }), async (req, res) => {
    const { ticket } = req.body;
    const decoded = (0, util_1.readTicket)(ticket, "login") ?? (0, util_1.readTicket)(ticket, "mfa");
    if (!decoded?.uid)
        throw (0, util_1.MfaInvalidTicket)();
    const phone = await (0, util_1.smsPhone)(decoded.uid);
    if (!phone)
        throw new util_1.ResponseError(400, { message: "SMS authentication is not enabled.", code: 60002 });
    util_1.PhoneVerification.send(phone, decoded.uid);
    res.json({ phone: (0, util_1.redactPhone)(phone) });
});
exports.default = router;
//# sourceMappingURL=send.js.map