"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const inputCaps_1 = require("@spacebar/api/util/utility/inputCaps");
const database_1 = require("@spacebar/database");
const router = (0, express_1.Router)({ mergeParams: true });
router.post("/", (0, middlewares_1.route)({ authentication: "never" }), async (req, res) => {
    (0, inputCaps_1.assertMaxLength)("username", req.body?.username, 32);
    const username = String(req.body?.username ?? "");
    database_1.User.assertUsernameAllowed(username);
    res.json({
        taken: !database_1.User.isValidPomeloUsername(username) || (await database_1.User.isUsernameTaken(username)),
    });
});
exports.default = router;
//# sourceMappingURL=username-attempt-unauthed.js.map