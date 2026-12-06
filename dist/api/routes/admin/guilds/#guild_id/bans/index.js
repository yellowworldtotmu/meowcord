"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const typeorm_1 = require("typeorm");
const middlewares_1 = require("@spacebar/api/middlewares");
const util_1 = require("@spacebar/api/util");
const database_1 = require("@spacebar/database");
const Sql_1 = require("@spacebar/database/Sql");
const router = (0, express_1.Router)({ mergeParams: true });
const summary = (user, id) => user
    ? { id: user.id, username: user.username, discriminator: user.discriminator, global_name: user.global_name ?? null, avatar: user.avatar ?? null }
    : { id, username: null, discriminator: null, global_name: null, avatar: null };
router.get("/", (0, middlewares_1.route)({
    right: "MANAGE_GUILDS",
    spacebarOnly: true,
    description: "List a server's bans by banned user id with who banned them and why. Pass `next` from a page as `after` to read the next one",
    query: {
        q: { type: "string", required: false, description: "An exact user id or part of a username or display name" },
        after: { type: "string", required: false },
        limit: { type: "number", required: false, description: "1 to 100, 50 by default" },
    },
}), async (req, res) => {
    const guild_id = req.params.guild_id;
    const q = (0, util_1.searchText)(req.query.q);
    const after = (0, util_1.snowflakeCursor)(req.query.after, "after");
    const limit = (0, util_1.cursorLimit)(req.query.limit, 50, 100);
    await database_1.Guild.findOneOrFail({ where: { id: guild_id }, select: { id: true } });
    const query = database_1.Ban.createQueryBuilder("ban")
        .innerJoin("ban.user", "user")
        .select(["ban.id", "ban.user_id", "ban.executor_id", "ban.reason"])
        .addSelect(["user.id", "user.username", "user.discriminator", "user.global_name", "user.avatar"])
        .where("ban.guild_id = :guild_id", { guild_id })
        .andWhere("ban.user_id IS DISTINCT FROM ban.executor_id")
        .orderBy("ban.user_id", "ASC")
        .limit(limit + 1);
    if (after)
        query.andWhere("ban.user_id > :after", { after });
    if (/^\d{15,20}$/.test(q))
        query.andWhere("ban.user_id = :exact", { exact: q });
    else if (q)
        query.andWhere(`(${(0, Sql_1.sqlLike)("user.username", ":q")} OR ${(0, Sql_1.sqlLike)("user.global_name", ":q")})`, { q: (0, util_1.likePattern)(q) });
    const [rows, total] = await Promise.all([
        query.getMany(),
        q ? null : database_1.Ban.createQueryBuilder("ban").where("ban.guild_id = :guild_id", { guild_id }).andWhere("ban.user_id IS DISTINCT FROM ban.executor_id").getCount(),
    ]);
    const { page, next } = (0, util_1.cursorPage)(rows, limit, (ban) => ban.user_id);
    const executorIds = [...new Set(page.map((ban) => ban.executor_id).filter((id) => !!id))];
    const executors = executorIds.length
        ? await database_1.User.find({ where: { id: (0, typeorm_1.In)(executorIds) }, select: { id: true, username: true, discriminator: true, global_name: true, avatar: true } })
        : [];
    res.json({
        total,
        next,
        bans: page.map((ban) => ({
            user: summary(ban.user, ban.user_id),
            reason: ban.reason ?? null,
            executor: ban.executor_id
                ? summary(executors.find((user) => user.id === ban.executor_id), ban.executor_id)
                : null,
        })),
    });
});
exports.default = router;
//# sourceMappingURL=index.js.map