"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.pickOwner = void 0;
const Sql_1 = require("@spacebar/database/Sql");
const express_1 = require("express");
const typeorm_1 = require("typeorm");
const HTTPError_1 = require("lambert-server/HTTPError");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const federatedAdmin_1 = require("@spacebar/api/util/utility/federatedAdmin");
const adminCursor_1 = require("@spacebar/api/util/utility/adminCursor");
const router = (0, express_1.Router)({ mergeParams: true });
const pickOwner = (user, id) => user
    ? {
        id: user.id,
        username: user.username,
        discriminator: user.discriminator,
        global_name: user.global_name ?? null,
        avatar: user.avatar ?? null,
    }
    : { id };
exports.pickOwner = pickOwner;
const scalarQuery = (value, name, fallback) => {
    if (value === undefined)
        return fallback;
    if (typeof value !== "string")
        throw new HTTPError_1.HTTPError(`${name} must be supplied once as a string`, 400);
    return value;
};
const paginationQuery = (value, name, fallback) => {
    const text = scalarQuery(value, name, String(fallback));
    if (!/^\d+$/.test(text) || !Number.isSafeInteger(Number(text)))
        throw new HTTPError_1.HTTPError(`${name} must be a non-negative safe integer`, 400);
    return Number(text);
};
const GUILD_SORTS = {
    newest: [["guild.id", "DESC"]],
    oldest: [["guild.id", "ASC"]],
    name: [
        ["guild.name", "ASC"],
        ["guild.id", "ASC"],
    ],
    members: [
        ["COALESCE(guild.member_count, 0)", "DESC"],
        ["guild.id", "DESC"],
    ],
};
router.get("/", (0, middlewares_1.route)({
    right: "MANAGE_GUILDS",
    spacebarOnly: true,
    description: "Search servers on this instance. `q` matches an exact id or part of the name.",
    query: {
        q: { type: "string", required: false },
        origin: {
            type: "string",
            required: false,
            description: "local (default) lists servers hosted here, remote lists mirrors of servers on other instances, all lists both. An exact id search ignores it",
        },
        sort: { type: "string", required: false, description: "newest (default), oldest, name or members" },
        limit: { type: "number", required: false },
        offset: { type: "number", required: false, description: "Up to 10,000. Use after past that" },
        after: { type: "string", required: false, description: "The next value of the previous page. It replaces offset and stays fast on any page" },
    },
}), async (req, res) => {
    const q = scalarQuery(req.query.q, "q", "").trim();
    if (q.length > 256)
        throw new HTTPError_1.HTTPError("q must be no longer than 256 characters", 400);
    const sort = scalarQuery(req.query.sort, "sort", "newest");
    if (!Object.hasOwn(GUILD_SORTS, sort))
        throw new HTTPError_1.HTTPError("sort must be newest, oldest, name or members", 400);
    const limit = Math.min(Math.max(paginationQuery(req.query.limit, "limit", 50), 1), 100);
    const order = GUILD_SORTS[sort];
    const after = (0, adminCursor_1.decodeCursor)(req.query.after, order.length);
    const offset = after ? 0 : (0, adminCursor_1.listOffset)(req.query.offset);
    const origin = (0, federatedAdmin_1.parseOrigin)(req.query.origin);
    if (/^\d{15,20}$/.test(q) && BigInt(q) > 9223372036854775807n)
        throw new HTTPError_1.HTTPError("The server id is outside the supported range", 400);
    const query = database_1.Guild.createQueryBuilder("guild").select([
        "guild.id",
        "guild.name",
        "guild.icon",
        "guild.owner_id",
        "guild.features",
        "guild.description",
        "guild.profile",
        "guild.federated_instance",
        "guild.member_count",
    ]);
    const [[firstColumn, firstOrder], ...tieBreaks] = order;
    query.orderBy(firstColumn, firstOrder);
    for (const [column, direction] of tieBreaks)
        query.addOrderBy(column, direction);
    const exactId = /^\d{15,20}$/.test(q);
    if (exactId)
        query.where("guild.id = :id", { id: q });
    else if (q)
        query.where(`${(0, Sql_1.sqlLike)("guild.name", ":q")}`, { q: `%${q.replace(/[\\%_]/g, "\\$&")}%` });
    const clause = exactId ? null : (0, federatedAdmin_1.originClause)("guild", origin);
    if (clause)
        query.andWhere(clause);
    const page = query.clone();
    if (after) {
        const { sql, params } = (0, adminCursor_1.keysetClause)(order, after);
        page.andWhere(sql, params);
    }
    const [rows, total] = await Promise.all([
        page
            .limit(limit + 1)
            .offset(offset)
            .getMany(),
        query.getCount(),
    ]);
    const { page: entities, next } = (0, adminCursor_1.cursorPage)(rows, limit, (guild) => (0, adminCursor_1.encodeCursor)(order.map(([column]) => (column.startsWith("COALESCE") ? (guild.member_count ?? 0) : String(guild[column.slice(6)])))));
    const ownerIds = [...new Set(entities.map((g) => g.owner_id).filter((id) => !!id))];
    const guildIds = entities.map((g) => g.id);
    const [owners, memberCounts] = await Promise.all([
        ownerIds.length
            ? database_1.User.find({
                where: { id: (0, typeorm_1.In)(ownerIds) },
                select: { id: true, username: true, discriminator: true, global_name: true },
            })
            : [],
        guildIds.length
            ? database_1.Member.createQueryBuilder("member")
                .select("member.guild_id", "guild_id")
                .addSelect("COUNT(*)", "count")
                .where("member.guild_id IN (:...guildIds)", { guildIds })
                .groupBy("member.guild_id")
                .getRawMany()
            : [],
    ]);
    const membersByGuild = new Map(memberCounts.map((row) => [String(row.guild_id), Number(row.count)]));
    res.json({
        total,
        next,
        guilds: entities.map((g) => ({
            id: g.id,
            name: g.name,
            icon: g.icon ?? null,
            description: g.description ?? null,
            features: g.features,
            member_count: membersByGuild.get(g.id) ?? 0,
            federated_instance: g.federated_instance ?? null,
            tag: g.profile?.tag ? { tag: g.profile.tag, badge_hash: g.profile.badge_hash ?? null } : null,
            owner: g.owner_id
                ? (0, exports.pickOwner)(owners.find((o) => o.id === g.owner_id), g.owner_id)
                : null,
        })),
    });
});
exports.default = router;
//# sourceMappingURL=index.js.map