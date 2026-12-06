"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const UserFieldCaps_1 = require("@spacebar/util/util/UserFieldCaps");
const router = (0, express_1.Router)({ mergeParams: true });
router.post("/", (0, middlewares_1.route)({}), async (req, res) => {
    const username = String(req.body?.username ?? "");
    (0, UserFieldCaps_1.assertMaxLength)("username", username, UserFieldCaps_1.UserFieldCaps.username);
    database_1.User.assertUsernameAllowed(username);
    res.json({
        taken: !database_1.User.isValidPomeloUsername(username) || (await database_1.User.isUsernameTaken(username, req.user_id)),
    });
});
exports.default = router;
//# sourceMappingURL=pomelo-attempt.js.map