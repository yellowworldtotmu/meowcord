"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const util_1 = require("@spacebar/api/util");
const database_1 = require("@spacebar/database");
const Sql_1 = require("@spacebar/database/Sql");
const util_2 = require("@spacebar/util");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({
    right: "MANAGE_GUILDS",
    spacebarOnly: true,
    description: "List or search a server's members, oldest account first. `q` matches an exact user id or part of a username, display name or nickname. Pass `next` from a page as `after` to read the next one",
    query: {
        q: { type: "string", required: false },
        after: { type: "string", required: false, description: "Return members whose user id is greater than this one" },
        limit: { type: "number", required: false, description: "1 to 100, 50 by default" },
    },
}), async (req, res) => {
    const guild_id = req.params.guild_id;
    const q = (0, util_1.searchText)(req.query.q);
    const after = (0, util_1.snowflakeCursor)(req.query.after, "after");
    const limit = (0, util_1.cursorLimit)(req.query.limit, 50, 100);
    const guild = await database_1.Guild.findOneOrFail({ where: { id: guild_id }, select: { id: true, owner_id: true, federated_instance: true } });
    const ids = database_1.Member.createQueryBuilder("member")
        .innerJoin("member.user", "user")
        .select("member.id", "id")
        .where("member.guild_id = :guild_id", { guild_id })
        .orderBy("member.id", "ASC")
        .limit(limit + 1);
    if (after)
        ids.andWhere("member.id > :after", { after });
    if (/^\d{15,20}$/.test(q))
        ids.andWhere("member.id = :exact", { exact: q });
    else if (q)
        ids.andWhere(`(${(0, Sql_1.sqlLike)("user.username", ":q")} OR ${(0, Sql_1.sqlLike)("user.global_name", ":q")} OR ${(0, Sql_1.sqlLike)("member.nick", ":q")})`, {
            q: (0, util_1.likePattern)(q),
        });
    const { page, next } = (0, util_1.cursorPage)((await ids.getRawMany()).map((row) => String(row.id)), limit, (id) => id);
    const [members, total, snap] = await Promise.all([
        page.length
            ? database_1.Member.createQueryBuilder("member")
                .innerJoin("member.user", "user")
                .leftJoin("member.roles", "role")
                .select(["member.index", "member.id", "member.nick", "member.joined_at", "member.communication_disabled_until", "member.pending", "role.id"])
                .addSelect(["user.id", "user.username", "user.discriminator", "user.global_name", "user.avatar", "user.bot", "user.rights", "user.federated_instance"])
                .where("member.guild_id = :guild_id", { guild_id })
                .andWhere("member.id IN (:...page)", { page })
                .orderBy("member.id", "ASC")
                .getMany()
            : [],
        q ? null : database_1.Member.count({ where: { guild_id } }),
        (0, util_2.loadStaffRoles)(),
    ]);
    const actor = { id: req.user_id, rights: req.rights.bitfield };
    res.json({
        total,
        next,
        members: members.map((member) => ({
            id: member.id,
            user: {
                id: member.user.id,
                username: member.user.username,
                discriminator: member.user.discriminator,
                global_name: member.user.global_name ?? null,
                avatar: member.user.avatar ?? null,
                bot: member.user.bot,
                federated_instance: member.user.federated_instance ?? null,
            },
            nick: member.nick ?? null,
            roles: member.roles.map((role) => role.id).filter((id) => id !== guild_id),
            joined_at: member.joined_at,
            pending: member.pending,
            communication_disabled_until: member.communication_disabled_until && member.communication_disabled_until.getTime() > Date.now() ? member.communication_disabled_until.toISOString() : null,
            owner: guild.owner_id === member.id,
            protected: !(0, util_1.canActOn)(actor, member.user, snap),
        })),
    });
});
exports.default = router;
//# sourceMappingURL=index.js.map