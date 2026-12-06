"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const typeorm_1 = require("typeorm");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/api/util");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({
    right: "VIEW_MODERATION",
    spacebarOnly: true,
    description: "Accounts still inside the new account quarantine window that no moderator has cleared, newest first",
}), async (req, res) => {
    res.json({ users: await (0, util_1.quarantinedAccounts)(Number(req.query.limit) || 100) });
});
router.post("/", (0, middlewares_1.route)({
    right: "MODERATE_USERS",
    spacebarOnly: true,
    requestBody: "AdminAutomodUsersSchema",
    description: "Lift the new account quarantine early for these accounts",
}), async (req, res) => {
    const { user_ids } = req.body;
    const users = await database_1.User.find({ where: { id: (0, typeorm_1.In)(user_ids) }, select: { id: true, username: true } });
    for (const user of users) {
        await (0, util_1.clearQuarantine)(user.id);
        await (0, util_1.recordAutomodAction)({
            user_id: user.id,
            username: user.username,
            rule: "quarantine",
            term: "a moderator cleared the quarantine",
            source: "admin",
            action: "log",
        }).catch(() => undefined);
    }
    res.json({ cleared: users.map((user) => user.id) });
});
exports.default = router;
//# sourceMappingURL=quarantine.js.map