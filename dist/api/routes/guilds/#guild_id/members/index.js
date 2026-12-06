"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const HTTPError_1 = require("lambert-server/HTTPError");
const typeorm_1 = require("typeorm");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const schemas_1 = require("@spacebar/schemas");
const router = (0, express_1.Router)({ mergeParams: true });
// TODO: send over websocket
// TODO: check for GUILD_MEMBERS intent
router.get("/", (0, middlewares_1.route)({
    query: {
        limit: {
            type: "number",
            description: "max number of members to return (1-1000). default 1",
        },
        after: {
            type: "string",
        },
    },
    responses: {
        200: {
            body: "PublicMemberListResponse",
        },
        403: {
            body: "APIErrorResponse",
        },
    },
}), async (req, res) => {
    const { guild_id } = req.params;
    const limit = Number(req.query.limit) || 1;
    if (limit > 1000 || limit < 1)
        throw new HTTPError_1.HTTPError("Limit must be between 1 and 1000");
    const after = typeof req.query.after === "string" && /^\d+$/.test(req.query.after) ? req.query.after : "0";
    await database_1.Member.IsInGuildOrFail(req.user_id, guild_id);
    const members = await database_1.Member.attachRoles(await database_1.Member.find({
        where: { guild_id, id: (0, typeorm_1.MoreThan)(after) },
        relations: { user: true },
        select: {
            index: true,
            ...Object.fromEntries(schemas_1.PublicMemberProjection.filter((x) => x !== "roles").map((x) => [x, true])),
            user: Object.fromEntries(schemas_1.PublicUserProjection.map((x) => [x, true])),
        },
        take: limit,
        order: { id: "ASC" },
    }));
    return res.json(members.map((m) => ({
        ...m.toPublicMember(),
        user: m.user.toPublicUser(),
        roles: m.roles.map((x) => x.id).filter((id) => id !== guild_id),
    })));
});
exports.default = router;
//# sourceMappingURL=index.js.map