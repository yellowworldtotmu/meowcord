"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const Sql_1 = require("@spacebar/database/Sql");
const express_1 = require("express");
const typeorm_1 = require("typeorm");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const extensions_1 = require("@spacebar/extensions");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({
    spacebarOnly: true,
    description: "Get available avatar decorations",
    responses: {
        200: {
            body: "PublicAvatarDecorationListResponse",
        },
    },
}), async (req, res) => {
    const memberships = await database_1.Member.find({
        select: { guild_id: true, roles: { id: true } },
        relations: { roles: true },
        where: { id: req.user_id },
    });
    const decos = (await database_1.AvatarDecoration.find({
        where: [
            { approved: true, public: true },
            { approved: true, uploader_id: req.user_id },
            {
                approved: true,
                allowed_user_ids: (0, typeorm_1.Raw)((columnAlias) => (0, Sql_1.sqlArrayIncludes)("CAST(:req_uid AS bigint)", columnAlias), {
                    req_uid: req.user_id,
                }),
            },
            {
                approved: true,
                allowed_guild_ids: (0, typeorm_1.Raw)((columnAlias) => `${columnAlias} && :guild_ids`, {
                    guild_ids: memberships.map((x) => x.guild_id),
                }),
            },
            {
                approved: true,
                allowed_role_ids: (0, typeorm_1.Raw)((columnAlias) => `${columnAlias} && :role_ids`, {
                    role_ids: memberships.flatMap((x) => x.roles.map((r) => r.id)),
                }),
            },
        ],
        relations: {
            uploader: true,
        },
        order: {
            id: "DESC",
        },
    })).map((x) => x.toPublicAvatarDecoration({ available: true }));
    res.json((0, extensions_1.arrayDistinctBy)(decos, (d) => d.id));
});
exports.default = router;
//# sourceMappingURL=index.js.map