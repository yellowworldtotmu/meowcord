"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const middlewares_1 = require("@spacebar/api/middlewares");
const util_1 = require("@spacebar/api/util");
const util_2 = require("@spacebar/util");
const express_1 = require("express");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({
    responses: {
        200: {
            body: "CaptchaConfigResponse",
        },
    },
    spacebarOnly: true,
    authentication: "never",
}), (req, res) => {
    const { register, login, passwordReset } = util_2.Config.get();
    const optional = (0, util_1.captchaEnabled)();
    if (!register.requireCaptcha && !optional)
        return res.json({ service: null, sitekey: null, endpoint: null, register: false, login: false, password_reset: false });
    res.json({
        service: "cap",
        sitekey: (0, util_1.capSitekey)(),
        endpoint: register.requireCaptcha ? (0, util_1.registrationCapEndpoint)() : (0, util_1.capEndpoint)(),
        register: register.requireCaptcha,
        login: login.requireCaptcha && optional,
        password_reset: passwordReset.requireCaptcha && optional,
        endpoints: {
            register: register.requireCaptcha ? (0, util_1.registrationCapEndpoint)() : (0, util_1.capEndpoint)(),
            login: (0, util_1.capContextEndpoint)("login"),
            password_reset: (0, util_1.capContextEndpoint)("password_reset"),
        },
    });
});
exports.default = router;
//# sourceMappingURL=captcha.js.map