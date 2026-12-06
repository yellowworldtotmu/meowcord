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
            body: "TokenOnlyResponse",
        },
        400: {
            body: "APIErrorResponse",
        },
    },
}), async (req, res) => {
    const user = await database_1.User.findOneOrFail({
        where: { id: req.user_id },
        select: { id: true, mfa_enabled: true, totp_secret: true },
    });
    if (!user.mfa_enabled || !user.totp_secret)
        throw new util_1.ResponseError(400, { message: "Two factor is not enabled.", code: 60002 });
    const { code } = req.body;
    if (code && !(0, util_1.hasRecentMfa)(req)) {
        if (!(await (0, util_1.throttledCodeAttempt)(req.user_id, () => (0, util_1.verifyMfaMethod)(req.user_id, "totp", code, { typ: "mfa", uid: req.user_id }))))
            throw (0, util_1.MfaInvalidCode)();
    }
    else
        await (0, util_1.requireMfa)(req);
    const keys = await database_1.SecurityKey.count({ where: { user_id: req.user_id } });
    await database_1.User.update({ id: req.user_id }, { mfa_enabled: keys > 0, totp_secret: "" });
    await (0, util_1.setSmsFlag)(req.user_id, false);
    if (!keys)
        await database_1.BackupCode.update({ user: { id: req.user_id } }, { expired: true });
    await (0, util_1.emitUserUpdate)(req.user_id);
    res.json({ token: (0, util_1.currentToken)(req) });
});
exports.default = router;
//# sourceMappingURL=disable.js.map