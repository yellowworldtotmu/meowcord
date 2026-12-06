"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const federatedAdmin_1 = require("@spacebar/api/util/utility/federatedAdmin");
const util_1 = require("@spacebar/api/util");
const router = (0, express_1.Router)({ mergeParams: true });
const inviteOverview = async (userId) => {
    const user = await database_1.User.findOneOrFail({ where: { id: userId }, select: { id: true, created_at: true } });
    const [quota, invites, chain, below, branch] = await Promise.all([
        (0, util_1.userInviteQuota)(user),
        database_1.InstanceInvite.find({ where: { creator_id: user.id }, order: { created_at: "DESC" }, take: 100 }),
        (0, util_1.inviteChainAbove)(user.id),
        (0, util_1.inviteTreeBelow)(user.id),
        (0, util_1.branchBelowUser)(user.id),
    ]);
    const people = await (0, util_1.inviteUserSummaries)(chain.flatMap((link) => [link.user_id, link.inviter_id ?? ""]));
    return {
        quota,
        invited_by: chain[0]?.invite_code || chain[0]?.inviter_id
            ? {
                inviter: chain[0].inviter_id ? (people.get(chain[0].inviter_id) ?? { id: chain[0].inviter_id }) : null,
                invite_code: chain[0].invite_code,
                joined_at: chain[0].joined_at ? new Date(chain[0].joined_at).toISOString() : null,
            }
            : null,
        chain: chain.filter((link) => link.inviter_id).map((link) => people.get(link.inviter_id) ?? { id: link.inviter_id }),
        invites: await (0, util_1.adminInviteRows)(invites),
        tree: below.tree,
        tree_shown: below.shown,
        branch_size: branch.length,
    };
};
router.get("/", (0, middlewares_1.route)({
    right: "VIEW_USERS",
    spacebarOnly: true,
    description: "Who invited a user, the invites they made, everyone below them in the invite tree and how many invites they have left",
}), async (req, res) => {
    await (0, util_1.assertCanViewUser)(req, String(req.params.user_id));
    res.json(await inviteOverview(String(req.params.user_id)));
});
router.patch("/", (0, middlewares_1.route)({
    right: "MANAGE_USERS",
    spacebarOnly: true,
    requestBody: "AdminUserInvitesUpdateSchema",
    description: "Give a user extra instance invites on top of the instance default",
}), async (req, res) => {
    const userId = String(req.params.user_id);
    (0, federatedAdmin_1.assertShadowUserEditable)(await database_1.User.findOneOrFail({ where: { id: userId }, select: { id: true, federated_instance: true } }), ["instance invites"]);
    await (0, util_1.assertCanActOnUser)(req, userId);
    await (0, util_1.setBonusInvites)(userId, req.body.bonus_invites);
    res.json(await inviteOverview(userId));
});
exports.default = router;
//# sourceMappingURL=index.js.map