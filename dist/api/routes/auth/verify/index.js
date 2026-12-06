"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const util_1 = require("@spacebar/api/util");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const util_2 = require("@spacebar/util");
const router = (0, express_1.Router)({ mergeParams: true });
router.post("/", (0, middlewares_1.route)({
    responses: {
        200: {
            body: "TokenResponse",
        },
        400: {
            body: "APIErrorOrCaptchaResponse",
        },
    },
    authentication: "optional",
}), async (req, res) => {
    const { token } = req.body;
    const config = util_2.Config.get();
    const captcha = await (0, util_1.checkCaptcha)(config.register.requireCaptcha, (0, util_1.captchaKeyFrom)(req));
    if (captcha)
        return res.status(400).json(captcha);
    const invalid = () => (0, util_2.FieldErrors)({
        token: {
            message: req.t("auth:password_reset.INVALID_TOKEN"),
            code: "INVALID_TOKEN",
        },
    });
    const decoded = (0, util_1.readTicket)(token, "email_verify");
    if (!decoded?.uid)
        throw invalid();
    const user = await database_1.User.findOne({
        where: { id: decoded.uid },
        select: { id: true, email: true, verified: true, disabled: true, deleted: true, mfa_enabled: true },
    });
    if (!user || user.disabled || user.deleted || !user.email || user.email !== decoded.email)
        throw invalid();
    const firstUse = !user.verified && ((await database_1.User.update({ id: user.id, verified: false }, { verified: true })).affected ?? 0) > 0;
    if (firstUse) {
        await (0, util_1.emitUserUpdate)(user.id);
        await (0, util_2.emitRequiredAction)(user.id);
    }
    if (req.user_id === user.id && req.headers.authorization)
        return res.json({ user_id: user.id, token: req.headers.authorization });
    if (!firstUse || user.mfa_enabled)
        return res.json({ user_id: user.id });
    res.json({ user_id: user.id, token: await (0, util_2.generateToken)(user.id) });
});
exports.default = router;
//# sourceMappingURL=index.js.map