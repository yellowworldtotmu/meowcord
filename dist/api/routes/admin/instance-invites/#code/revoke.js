"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const HTTPError_1 = require("lambert-server/HTTPError");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/api/util");
const router = (0, express_1.Router)({ mergeParams: true });
router.post("/", (0, middlewares_1.route)({
    right: "MANAGE_USERS",
    spacebarOnly: true,
    requestBody: "AdminInstanceInviteRevokeSchema",
    description: "Revoke an instance invite, and optionally disable the accounts that joined with it or everyone below it in the invite tree",
}), async (req, res) => {
    const code = String(req.params.code);
    if (!(0, util_1.isInviteCode)(code) || !(await database_1.InstanceInvite.exists({ where: { code } })))
        throw new HTTPError_1.HTTPError("Unknown invite", 404);
    const { disable = "none" } = req.body;
    await (0, util_1.revokeInvite)(code, req.user_id);
    const targets = disable === "branch" ? await (0, util_1.branchBelowInvite)(code) : disable === "joined" ? await (0, util_1.joinedWithInvite)(code) : [];
    const result = targets.length ? await (0, util_1.disableAccounts)(targets, req.user_id) : { disabled: 0, skipped: 0 };
    const invite = await database_1.InstanceInvite.findOneOrFail({ where: { code } });
    res.json({ invite: (await (0, util_1.adminInviteRows)([invite]))[0], ...result });
});
exports.default = router;
//# sourceMappingURL=revoke.js.map