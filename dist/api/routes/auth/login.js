"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const tslib_1 = require("tslib");
const bcrypt_1 = tslib_1.__importDefault(require("bcrypt"));
const express_1 = require("express");
const util_1 = require("@spacebar/api/util");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const util_2 = require("@spacebar/util");
const schemas_1 = require("@spacebar/schemas");
const OpenGraph_1 = require("@spacebar/util/util/OpenGraph");
const router = (0, express_1.Router)({ mergeParams: true });
router.post("/", (0, middlewares_1.route)({
    requestBody: "LoginSchema",
    responses: {
        200: {
            body: "LoginResponse",
        },
        400: {
            body: "APIErrorOrCaptchaResponse",
        },
    },
    authentication: "never",
}), async (req, res) => {
    const { login, password, undelete } = req.body;
    const config = util_2.Config.get();
    const captcha = await (0, util_1.checkCaptcha)(config.login.requireCaptcha, (0, util_1.captchaKeyFrom)(req), "login");
    if (captcha)
        return res.status(400).json(captcha);
    const user = await database_1.User.findOneOrFail({
        where: database_1.User.loginWhere(login),
        select: {
            data: true,
            id: true,
            disabled: true,
            flags: true,
            deleted: true,
            account_standing: true,
            suspended_until: true,
            join_status: true,
            totp_secret: true,
            mfa_enabled: true,
            webauthn_enabled: true,
            security_keys: true,
            verified: true,
            rights: true,
            username: true,
        },
        relations: { security_keys: true, settings: true },
    }).catch(() => {
        throw (0, util_2.FieldErrors)({
            login: {
                message: req.t("auth:login.INVALID_LOGIN"),
                code: "INVALID_LOGIN",
            },
            password: {
                message: req.t("auth:login.INVALID_LOGIN"),
                code: "INVALID_LOGIN",
            },
        });
    });
    await (0, util_1.assertLoginNotLocked)(user.id, req.ip);
    // the salt is saved in the password refer to bcrypt docs
    const same_password = await bcrypt_1.default.compare(password, user.data.hash || "");
    if (!same_password) {
        await (0, util_1.recordFailedLogin)(user.id, req.ip);
        throw (0, util_2.FieldErrors)({
            login: {
                message: req.t("auth:login.INVALID_LOGIN"),
                code: "INVALID_LOGIN",
            },
            password: {
                message: req.t("auth:login.INVALID_LOGIN"),
                code: "INVALID_LOGIN",
            },
        });
    }
    await (0, util_1.clearFailedLogins)(user.id, req.ip);
    if (!(0, util_2.isStaffAccount)(user, await (0, util_2.loadStaffRoles)()))
        await (0, util_1.assertIpNotBanned)(req.ip, "Sign-in from this network is blocked on this instance");
    const appealHint = ` To see why or send an appeal, go to ${(0, OpenGraph_1.requestOrigin)(req)}/appeal.`;
    const refuse = (code, message) => {
        throw (0, util_2.FieldErrors)({ login: { code, message }, password: { code, message } });
    };
    if (user.join_status === "pending")
        refuse("ACCOUNT_PENDING_APPROVAL", `Your account is waiting for a moderator to approve it. Try again once it's approved.${appealHint}`);
    if (user.join_status === "rejected")
        refuse("ACCOUNT_NOT_APPROVED", "A moderator didn't approve this account.");
    if (user.suspended_until && new Date(user.suspended_until).getTime() > Date.now())
        refuse("ACCOUNT_SUSPENDED", `This account is suspended until ${new Date(user.suspended_until).toUTCString()} for breaking the rules.${appealHint}`);
    if (!undelete && user.deleted)
        return res.status(400).json({
            message: "This account is scheduled for deletion.",
            code: 20011,
        });
    if (user.account_standing === schemas_1.AccountStandingState.SUSPENDED || (user.disabled && (!undelete || (0, util_1.isStaffDisabled)(user.flags))))
        return res.status(400).json({
            message: `${req.t("auth:login.ACCOUNT_DISABLED")}${user.account_standing === schemas_1.AccountStandingState.SUSPENDED || (0, util_1.isStaffDisabled)(user.flags) ? appealHint : ""}`,
            code: 20013,
        });
    await (0, util_1.assertLoginIpCap)(req.ip, user);
    const mfa = await (0, util_1.loginMfaResponse)(req, user, { undelete: !!undelete });
    if (mfa)
        return res.json(mfa);
    if (undelete) {
        // undelete refers to un'disable' here
        if (user.disabled)
            await database_1.User.update({ id: user.id }, { disabled: false });
        if (user.deleted)
            await database_1.User.update({ id: user.id }, { deleted: false });
    }
    const token = await (0, util_2.generateToken)(user.id);
    // Notice this will have a different token structure, than discord
    // Discord header is just the user id as string, which is not possible with npm-jsonwebtoken package
    // https://user-images.githubusercontent.com/6506416/81051916-dd8c9900-8ec2-11ea-8794-daf12d6f31f0.png
    res.json({
        user_id: user.id,
        token,
        user_settings: { locale: user.settings?.locale, theme: user.settings?.theme },
    });
});
/**
 * POST /auth/login
 * @argument { login: "email@gmail.com", password: "cleartextpassword", undelete: false, captcha_key: null, login_source: null, gift_code_sku_id: null, }

 * MFA required:
 * @returns {"token": null, "mfa": true, "sms": true, "ticket": "SOME TICKET JWT TOKEN"}

 * WebAuthn MFA required:
 * @returns {"token": null, "mfa": true, "webauthn": true, "sms": true, "ticket": "SOME TICKET JWT TOKEN"}

 * Captcha required:
 * @returns {"captcha_key": ["captcha-required"], "captcha_sitekey": "fosscord", "captcha_service": "cap"}

 * Sucess:
 * @returns {"token": "USERTOKEN", "settings": {"locale": "en", "theme": "dark"}}

 */
exports.default = router;
//# sourceMappingURL=login.js.map