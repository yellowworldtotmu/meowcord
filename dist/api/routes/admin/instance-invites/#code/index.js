"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const HTTPError_1 = require("lambert-server/HTTPError");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/api/util");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({
    right: "VIEW_USERS",
    spacebarOnly: true,
    description: "An instance invite with everyone who joined with it and how many accounts sit below it in the invite tree",
}), async (req, res) => {
    const code = String(req.params.code);
    const invite = (0, util_1.isInviteCode)(code) ? await database_1.InstanceInvite.findOne({ where: { code } }) : null;
    if (!invite)
        throw new HTTPError_1.HTTPError("Unknown invite", 404);
    const [joined, branch] = await Promise.all([database_1.InstanceInviteUser.find({ where: { invite_code: code }, order: { joined_at: "DESC" }, take: 500 }), (0, util_1.branchBelowInvite)(code)]);
    const people = await (0, util_1.inviteUserSummaries)(joined.map((row) => String(row.user_id)));
    res.json({
        ...(await (0, util_1.adminInviteRows)([invite]))[0],
        branch_size: branch.length,
        joined_users: joined.map((row) => ({
            user: people.get(String(row.user_id)) ?? { id: String(row.user_id) },
            joined_at: row.joined_at ? new Date(row.joined_at).toISOString() : null,
        })),
    });
});
exports.default = router;
//# sourceMappingURL=index.js.map