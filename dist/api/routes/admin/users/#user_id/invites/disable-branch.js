"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/api/util");
const router = (0, express_1.Router)({ mergeParams: true });
router.post("/", (0, middlewares_1.route)({
    right: "MODERATE_USERS",
    spacebarOnly: true,
    requestBody: "AdminUserInviteBranchSchema",
    description: "Disable every account a user brought in, directly or further down the invite tree, and revoke their invites. Staff accounts are skipped",
}), async (req, res) => {
    const userId = String(req.params.user_id);
    await database_1.User.findOneOrFail({ where: { id: userId }, select: { id: true } });
    const branch = await (0, util_1.branchBelowUser)(userId);
    const targets = req.body.include_user ? [userId, ...branch] : branch;
    res.json({ branch_size: branch.length, ...(await (0, util_1.disableAccounts)(targets, req.user_id)) });
});
exports.default = router;
//# sourceMappingURL=disable-branch.js.map