"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const inputCaps_1 = require("@spacebar/api/util/utility/inputCaps");
const database_1 = require("@spacebar/database");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({ authentication: "never" }), async (req, res) => {
    (0, inputCaps_1.assertMaxLength)("global_name", req.query.global_name, 32);
    res.json({ username: await database_1.User.suggestUsername(String(req.query.global_name ?? "")) });
});
exports.default = router;
//# sourceMappingURL=username-suggestions-unauthed.js.map