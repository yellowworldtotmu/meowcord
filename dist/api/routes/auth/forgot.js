"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const util_1 = require("@spacebar/api/util");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const util_2 = require("@spacebar/util");
const router = (0, express_1.Router)({ mergeParams: true });
const minimumResponseMs = 400;
router.post("/", (0, middlewares_1.route)({
    requestBody: "ForgotPasswordSchema",
    responses: {
        200: {},
        400: {
            body: "APIErrorOrCaptchaResponse",
        },
    },
    authentication: "never",
}), async (req, res) => {
    const { login } = req.body;
    if (!login?.trim())
        throw (0, util_2.FieldErrors)({
            login: { code: "BASE_TYPE_REQUIRED", message: req.t("common:field.BASE_TYPE_REQUIRED") },
        });
    const config = util_2.Config.get();
    const captcha = await (0, util_1.checkCaptcha)(config.passwordReset.requireCaptcha, (0, util_1.captchaKeyFrom)(req), "password_reset");
    if (captcha)
        return res.status(400).json(captcha);
    const started = Date.now();
    const user = await database_1.User.findOne({
        where: database_1.User.loginWhere(login),
        select: { username: true, discriminator: true, id: true, email: true, deleted: true },
    });
    const email = user?.deleted ? undefined : user?.email;
    if (user && email)
        Promise.resolve()
            .then(() => util_2.Email.sendResetPassword(user, email))
            .catch((e) => console.error(`Failed to send password reset email to ${user.tag} (${user.id}): ${e}`));
    await new Promise((resolve) => setTimeout(resolve, Math.max(0, started + minimumResponseMs - Date.now())));
    res.json({ method: "password_reset" });
});
exports.default = router;
//# sourceMappingURL=forgot.js.map