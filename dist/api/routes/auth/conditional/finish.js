"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const util_1 = require("@spacebar/api/util");
const database_1 = require("@spacebar/database");
const util_2 = require("@spacebar/util");
const router = (0, express_1.Router)({ mergeParams: true });
router.post("/", (0, middlewares_1.route)({ authentication: "never", spacebarOnly: false }), async (req, res) => {
    const { ticket, credential } = req.body;
    const decoded = (0, util_1.readTicket)(ticket, "passwordless");
    if (!decoded?.ch || !decoded.origin)
        throw (0, util_1.MfaInvalidTicket)();
    const key = await (0, util_1.findCredential)(credential);
    if (!key || !(await (0, util_1.guardedMfaAttempt)(ticket, () => (0, util_1.verifyAssertion)(credential, decoded.ch, decoded.origin, key, true))))
        throw new util_1.ResponseError(400, { message: "Invalid passkey", code: 60008 });
    const user = await database_1.User.findOneOrFail({
        where: { id: key.user_id },
        select: { id: true, disabled: true, deleted: true },
        relations: { settings: true },
    });
    if (user.deleted)
        throw new util_1.ResponseError(400, {
            message: "This account is scheduled for deletion.",
            code: 20011,
        });
    if (user.disabled)
        throw new util_1.ResponseError(400, { message: "This account is disabled.", code: 20013 });
    res.json({
        user_id: user.id,
        token: await (0, util_2.generateToken)(user.id),
        user_settings: { locale: user.settings?.locale, theme: user.settings?.theme },
    });
});
exports.default = router;
//# sourceMappingURL=finish.js.map