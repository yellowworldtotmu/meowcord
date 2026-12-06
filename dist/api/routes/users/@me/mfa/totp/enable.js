"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const util_1 = require("@spacebar/api/util");
const database_1 = require("@spacebar/database");
const router = (0, express_1.Router)({ mergeParams: true });
router.post("/", (0, middlewares_1.route)({
    responses: {
        200: {
            body: "TokenWithBackupCodesResponse",
        },
        400: {
            body: "APIErrorResponse",
        },
    },
}), async (req, res) => {
    const { password, secret, code } = req.body;
    const user = await database_1.User.findOneOrFail({
        where: { id: req.user_id },
        select: { id: true, mfa_enabled: true, totp_secret: true },
    });
    if (user.mfa_enabled && user.totp_secret)
        throw new util_1.ResponseError(400, { message: "Two factor is already enabled.", code: 60001 });
    await (0, util_1.requireMfa)(req, { password });
    if (!secret || !/^[A-Z2-7]{16,64}$/i.test(secret))
        throw new util_1.ResponseError(400, { message: "Invalid two-factor secret", code: 60005 });
    if (!(0, util_1.verifyTotp)(secret, code))
        throw (0, util_1.MfaInvalidCode)();
    await database_1.User.update({ id: req.user_id }, { mfa_enabled: true, totp_secret: secret.toUpperCase() });
    const codes = await (0, util_1.freshBackupCodes)(req.user_id);
    const token = await (0, util_1.restartOtherSessions)(req);
    await (0, util_1.emitUserUpdate)(req.user_id);
    res.json({
        token,
        backup_codes: (0, util_1.serializeBackupCodes)(req.user_id, codes),
    });
});
exports.default = router;
//# sourceMappingURL=enable.js.map