"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const tslib_1 = require("tslib");
const node_crypto_1 = tslib_1.__importDefault(require("node:crypto"));
const bcrypt_1 = tslib_1.__importDefault(require("bcrypt"));
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const util_1 = require("@spacebar/api/util");
const database_1 = require("@spacebar/database");
const util_2 = require("@spacebar/util");
const router = (0, express_1.Router)({ mergeParams: true });
router.post("/", (0, middlewares_1.route)({
    responses: {
        200: {
            body: "TokenOnlyResponse",
        },
        400: {
            body: "APIErrorOrCaptchaResponse",
        },
    },
    authentication: "never",
}), async (req, res) => {
    const { password, token, ticket, code, method } = req.body;
    const invalid = () => (0, util_2.FieldErrors)({
        password: {
            message: req.t("auth:password_reset.INVALID_TOKEN"),
            code: "INVALID_TOKEN",
        },
    });
    const decoded = (0, util_1.readTicket)(token, "password_reset");
    if (!decoded?.uid)
        throw invalid();
    const user = await database_1.User.findOne({
        where: { id: decoded.uid },
        select: {
            id: true,
            username: true,
            discriminator: true,
            email: true,
            data: true,
            mfa_enabled: true,
            totp_secret: true,
            disabled: true,
            flags: true,
            deleted: true,
        },
    });
    const ph = node_crypto_1.default
        .createHash("sha256")
        .update(user?.data?.hash ?? "")
        .digest("base64url")
        .slice(0, 16);
    if (!user || user.deleted || ph !== decoded.ph)
        throw invalid();
    const min = util_2.Config.get().register.password.minLength ?? 8;
    if (typeof password !== "string" || password.length < min || password.length > 72)
        throw (0, util_2.FieldErrors)({
            password: {
                code: "PASSWORD_REQUIREMENTS_MIN_LENGTH",
                message: req.t("auth:register.PASSWORD_REQUIREMENTS_MIN_LENGTH", { min }),
            },
        });
    if (!ticket) {
        const mfa = await (0, util_1.loginMfaResponse)(req, user, { reset: decoded.uid });
        if (mfa)
            return res.json({ ...mfa, token: undefined, login_instance_id: undefined });
    }
    else {
        const mfaTicket = (0, util_1.readTicket)(ticket, "login");
        if (!mfaTicket?.uid || mfaTicket.reset !== user.id)
            throw (0, util_1.MfaInvalidTicket)();
        if (!(await (0, util_1.guardedMfaAttempt)(ticket, () => (0, util_1.verifyMfaMethod)(user.id, method ?? "totp", code, mfaTicket))))
            throw (0, util_1.MfaInvalidCode)();
    }
    await database_1.User.update({ id: user.id }, {
        data: {
            ...user.data,
            hash: await bcrypt_1.default.hash(password, 12),
            valid_tokens_since: new Date(),
        },
        disabled: !!user.disabled && (0, util_1.isStaffDisabled)(user.flags),
    });
    await (0, util_1.revokeSessions)(user.id);
    if (user.email)
        await util_2.Email.sendPasswordChanged(user, user.email).catch(() => { });
    res.json({ token: await (0, util_2.generateToken)(user.id) });
});
exports.default = router;
//# sourceMappingURL=reset.js.map