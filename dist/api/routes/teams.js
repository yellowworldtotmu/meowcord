"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const HTTPError_1 = require("lambert-server/HTTPError");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const schemas_1 = require("@spacebar/schemas");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({
    query: {
        include_payout_account_status: {
            type: "boolean",
            description: "Whether to include team payout account status in the response (default false)",
        },
    },
    responses: {
        200: {
            body: "TeamListResponse",
        },
    },
}), async (req, res) => {
    const teams = await database_1.Team.find({
        where: {
            owner_user_id: req.user_id,
        },
        relations: { members: true },
    });
    res.send(teams);
});
router.post("/", (0, middlewares_1.route)({
    requestBody: "TeamCreateSchema",
    responses: {
        200: {
            body: "Team",
        },
    },
}), async (req, res) => {
    const user = await database_1.User.findOneOrFail({
        where: { id: req.user_id },
        select: { mfa_enabled: true },
    });
    if (!user.mfa_enabled)
        throw new HTTPError_1.HTTPError("You must enable MFA to create a team");
    const body = req.body;
    const team = database_1.Team.create({
        name: body.name,
        owner_user_id: req.user_id,
    });
    await team.save();
    await database_1.TeamMember.create({
        user_id: req.user_id,
        team_id: team.id,
        membership_state: schemas_1.TeamMemberState.ACCEPTED,
        permissions: ["*"],
        role: schemas_1.TeamMemberRole.ADMIN,
    }).save();
    res.json(team.toJSON());
});
exports.default = router;
//# sourceMappingURL=teams.js.map