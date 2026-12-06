"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const HTTPError_1 = require("lambert-server/HTTPError");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const util_2 = require("@spacebar/api/util");
const router = (0, express_1.Router)({ mergeParams: true });
const currentUser = async (req) => {
    if (req.user_bot)
        throw new HTTPError_1.HTTPError("Bots can't invite people to the instance", 403);
    return database_1.User.findOneOrFail({ where: { id: req.user_id }, select: { id: true, created_at: true } });
};
router.get("/", (0, middlewares_1.route)({
    spacebarOnly: true,
    description: "Your instance invites, how many you have left and who joined with them",
    responses: { 200: {} },
}), async (req, res) => {
    const user = await currentUser(req);
    const now = new Date();
    const [quota, invites, joined] = await Promise.all([
        (0, util_2.userInviteQuota)(user, now),
        database_1.InstanceInvite.find({ where: { creator_id: user.id, staff: false }, order: { created_at: "DESC" }, take: 100 }),
        database_1.InstanceInviteUser.find({ where: { inviter_id: user.id }, order: { joined_at: "DESC" }, take: 200 }),
    ]);
    const people = await (0, util_2.inviteUserSummaries)(joined.map((row) => String(row.user_id)));
    res.json({
        invite_only: util_1.Config.get().register.requireInvite,
        quota,
        limits: (0, util_2.userInviteOptions)(quota.available),
        invites: invites.map((invite) => ({
            ...(0, util_2.serializeInvite)(invite, now),
            joined: joined.filter((row) => row.invite_code === invite.code).length,
        })),
        joined: joined
            .filter((row) => people.has(String(row.user_id)))
            .map((row) => {
            const person = people.get(String(row.user_id));
            return {
                user: { id: person.id, username: person.username, global_name: person.global_name, avatar: person.avatar },
                invite_code: row.invite_code,
                joined_at: row.joined_at ? new Date(row.joined_at).toISOString() : null,
            };
        }),
    });
});
router.post("/", (0, middlewares_1.route)({
    spacebarOnly: true,
    requestBody: "InstanceInviteCreateSchema",
    description: "Create an instance invite out of your remaining invites",
    responses: { 201: {}, 400: { body: "APIErrorResponse" }, 403: { body: "APIErrorResponse" } },
}), async (req, res) => {
    const user = await currentUser(req);
    const invite = await (0, util_2.createUserInvite)(user, req.body);
    res.status(201).json({ ...(0, util_2.serializeInvite)(invite), joined: 0 });
});
exports.default = router;
//# sourceMappingURL=index.js.map