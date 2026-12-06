"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const schemas_1 = require("@spacebar/schemas");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({
    oauth2: ["guilds.members.read"],
    description: "Get the current user's member object in a guild",
    responses: {
        200: { body: "PublicMember" },
        404: { body: "APIErrorResponse" },
    },
}), async (req, res) => {
    const { guild_id } = req.params;
    const member = await database_1.Member.findOne({
        where: { id: req.user_id, guild_id },
        relations: { roles: true, user: true },
        select: {
            index: true,
            ...Object.fromEntries(schemas_1.PublicMemberProjection.map((x) => [x, true])),
            user: Object.fromEntries(schemas_1.PublicUserProjection.map((x) => [x, true])),
            roles: { id: true },
        },
    });
    if (!member)
        throw util_1.DiscordApiErrors.UNKNOWN_GUILD;
    res.json({
        ...member.toPublicMember(),
        user: member.user.toPublicUser(),
        roles: member.roles.map((x) => x.id).filter((id) => id !== guild_id),
    });
});
exports.default = router;
//# sourceMappingURL=member.js.map