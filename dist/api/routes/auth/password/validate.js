"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const util_1 = require("@spacebar/util");
const router = (0, express_1.Router)({ mergeParams: true });
router.post("/", (0, middlewares_1.route)({ authentication: "optional", spacebarOnly: false }), (req, res) => {
    const password = typeof req.body?.password === "string" ? req.body.password : "";
    const min = util_1.Config.get().register.password.minLength ?? 8;
    const classes = [/[a-z]/, /[A-Z]/, /[0-9]/, /[^A-Za-z0-9]/].filter((x) => x.test(password)).length;
    const unique = new Set(password).size;
    const score = password.length < min ? 0 : Math.min(4, Math.floor(classes / 2) + (password.length >= 12 ? 1 : 0) + (password.length >= 16 ? 1 : 0) + (unique >= 8 ? 1 : 0));
    res.json({ valid: password.length >= min && password.length <= 72, password_strength: score });
});
exports.default = router;
//# sourceMappingURL=validate.js.map