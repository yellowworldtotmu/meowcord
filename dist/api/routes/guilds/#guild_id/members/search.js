"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const HTTPError_1 = require("lambert-server/HTTPError");
const typeorm_1 = require("typeorm");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({
    query: {
        query: {
            type: "string",
            description: "username, global name or nickname prefix to match",
        },
        limit: {
            type: "number",
            description: "max number of members to return (1-1000). default 1",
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
    const query = typeof req.query.query === "string" ? req.query.query.toLowerCase() : "";
    await database_1.Member.IsInGuildOrFail(req.user_id, guild_id);
    const prefix = `${query.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
    const members = await database_1.Member.createQueryBuilder("member")
        .leftJoinAndSelect("member.user", "user")
        .leftJoinAndSelect("member.roles", "role")
        .where("member.guild_id = :guild_id", { guild_id })
        .andWhere(new typeorm_1.Brackets((qb) => qb
        .where("LOWER(user.username) LIKE :prefix", { prefix })
        .orWhere("LOWER(user.global_name) LIKE :prefix", { prefix })
        .orWhere("LOWER(member.nick) LIKE :prefix", { prefix })))
        .orderBy("member.joined_at", "ASC")
        .getMany();
    return res.json(members.slice(0, limit).map((m) => ({
        ...m.toPublicMember(),
        user: m.user.toPublicUser(),
        roles: m.roles.map((x) => x.id).filter((id) => id !== guild_id),
    })));
});
exports.default = router;
//# sourceMappingURL=search.js.map