"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.userSearchQuery = exports.parseUserHandle = exports.paginationQuery = exports.scalarQuery = exports.applyUserTag = exports.userTag = exports.assertCanTakeOver = exports.assertCanManage = exports.pickAdminUser = exports.ADMIN_USER_COLUMNS = void 0;
const Sql_1 = require("@spacebar/database/Sql");
const express_1 = require("express");
const typeorm_1 = require("typeorm");
const HTTPError_1 = require("lambert-server/HTTPError");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const schemas_1 = require("@spacebar/schemas");
const util_1 = require("@spacebar/api/util");
const util_2 = require("@spacebar/util");
const federatedAdmin_1 = require("@spacebar/api/util/utility/federatedAdmin");
const router = (0, express_1.Router)({ mergeParams: true });
exports.ADMIN_USER_COLUMNS = [
    "id",
    "username",
    "discriminator",
    "global_name",
    "avatar",
    "email",
    "created_at",
    "disabled",
    "deleted",
    "verified",
    "premium_type",
    "rights",
    "bot",
    "flags",
    "public_flags",
    "badge_ids",
    "hide_premium_badge",
    "account_standing",
    "suspended_until",
    "join_status",
    "join_reason",
    "federated_instance",
];
// entities carry class-level defaults for every column, so only ever send the columns we selected
const pickAdminUser = (user) => ({
    ...Object.fromEntries(exports.ADMIN_USER_COLUMNS.map((c) => [c, user[c] ?? null])),
    tag: (0, exports.userTag)(user),
});
exports.pickAdminUser = pickAdminUser;
const assertCanManage = (req, target) => {
    if ((0, util_1.isProtectedStaffTarget)({ id: req.user_id, rights: req.rights.bitfield }, target))
        throw new HTTPError_1.HTTPError("Only operators can manage other staff accounts", 403);
};
exports.assertCanManage = assertCanManage;
const assertCanTakeOver = async (req, target) => {
    (0, exports.assertCanManage)(req, target);
    if (req.user_id === target.id || req.rights.bitfield & util_2.Rights.FLAGS.OPERATOR)
        return;
    const staffRights = util_2.STAFF_RIGHTS.reduce((mask, right) => mask | util_2.Rights.FLAGS[right], 0n);
    const missing = (0, util_2.effectiveRightsSync)(target.id, target.rights, await (0, util_2.loadStaffRoles)()).bitfield & staffRights & ~req.rights.bitfield;
    if (missing)
        throw new HTTPError_1.HTTPError("You can't reset sign-in for an account that holds staff rights you don't have", 403);
};
exports.assertCanTakeOver = assertCanTakeOver;
const TAG_FLAGS = {
    verified: Number(schemas_1.UserFlags.FLAGS.VERIFIED_BOT),
    ai: Number(schemas_1.UserFlags.FLAGS.AI_ACCOUNT),
    official: Number(schemas_1.UserFlags.FLAGS.OFFICIAL_TAG),
    system: Number(schemas_1.UserFlags.FLAGS.SYSTEM_TAG),
};
const userTag = (user) => {
    const flags = Number(user.public_flags ?? 0);
    if (flags & TAG_FLAGS.official)
        return "official";
    if (flags & TAG_FLAGS.system)
        return "system";
    const verified = (flags & TAG_FLAGS.verified) !== 0;
    if (flags & TAG_FLAGS.ai)
        return verified ? "verified_ai" : "ai";
    return verified ? "verified_bot" : "none";
};
exports.userTag = userTag;
// public_flags is what other clients see; flags is what the user's own client sees, so both carry the tag
const applyUserTag = (user, tag) => {
    const wanted = (tag === "verified_bot" || tag === "verified_ai" ? TAG_FLAGS.verified : 0) |
        (tag === "ai" || tag === "verified_ai" ? TAG_FLAGS.ai : 0) |
        (tag === "official" ? TAG_FLAGS.official : 0) |
        (tag === "system" ? TAG_FLAGS.system : 0);
    const mask = TAG_FLAGS.verified | TAG_FLAGS.ai | TAG_FLAGS.official | TAG_FLAGS.system;
    user.public_flags = (Number(user.public_flags ?? 0) & ~mask) | wanted;
    user.flags = Number((BigInt(user.flags ?? 0) & ~BigInt(mask)) | BigInt(wanted));
};
exports.applyUserTag = applyUserTag;
const scalarQuery = (value, name, fallback) => {
    if (value === undefined)
        return fallback;
    if (typeof value !== "string")
        throw new HTTPError_1.HTTPError(`${name} must be supplied once as a string`, 400);
    return value;
};
exports.scalarQuery = scalarQuery;
const paginationQuery = (value, name, fallback) => {
    const text = (0, exports.scalarQuery)(value, name, String(fallback));
    if (!/^\d+$/.test(text) || !Number.isSafeInteger(Number(text)))
        throw new HTTPError_1.HTTPError(`${name} must be a non-negative safe integer`, 400);
    return Number(text);
};
exports.paginationQuery = paginationQuery;
const USER_FILTERS = ["all", "disabled", "suspended", "pending", "with_reason", "bots", "verified", "unverified"];
const USER_SORTS = {
    newest: [
        ["user.created_at", "DESC"],
        ["user.id", "DESC"],
    ],
    oldest: [
        ["user.created_at", "ASC"],
        ["user.id", "ASC"],
    ],
    name: [
        ["user.username", "ASC"],
        ["user.id", "ASC"],
    ],
};
const parseUserHandle = (q) => {
    const handle = /^@?(.+?)#(\d{1,4})$/.exec(q);
    if (handle)
        return { text: handle[1], discriminator: handle[2] };
    return { text: q.startsWith("@") && q.length > 1 ? q.slice(1) : q, discriminator: undefined };
};
exports.parseUserHandle = parseUserHandle;
const userSearchQuery = (req) => {
    const q = (0, exports.scalarQuery)(req.query.q, "q", "").trim();
    if (q.length > 256)
        throw new HTTPError_1.HTTPError("q must be no longer than 256 characters", 400);
    const filter = (0, exports.scalarQuery)(req.query.filter, "filter", "all");
    if (!USER_FILTERS.includes(filter))
        throw new HTTPError_1.HTTPError("filter must be all, disabled, suspended, pending, with_reason, bots, verified or unverified", 400);
    const ipText = (0, exports.scalarQuery)(req.query.ip, "ip", "").trim();
    const ip = ipText ? (0, util_1.parseIp)(ipText) : (0, util_1.parseIp)(q);
    if (ipText && !ip)
        throw new HTTPError_1.HTTPError("ip must be an IPv4 or IPv6 address", 400);
    const sort = (0, exports.scalarQuery)(req.query.sort, "sort", "newest");
    if (!Object.hasOwn(USER_SORTS, sort))
        throw new HTTPError_1.HTTPError("sort must be newest, oldest or name", 400);
    const origin = (0, federatedAdmin_1.parseOrigin)(req.query.origin);
    const exactId = !ip && /^\d{15,20}$/.test(q);
    const handle = (0, exports.parseUserHandle)(q);
    const searchPattern = `%${handle.text.replace(/[\\%_]/g, "\\$&")}%`;
    const [[firstColumn, firstOrder], ...tieBreaks] = USER_SORTS[sort];
    const query = database_1.User.createQueryBuilder("user").orderBy(firstColumn, firstOrder);
    for (const [column, order] of tieBreaks)
        query.addOrderBy(column, order);
    if (ip) {
        const ips = (0, util_1.ipVariants)(ip);
        query.where(new typeorm_1.Brackets((qb) => qb.where("user.registration_ip IN (:...ips)", { ips }).orWhere("user.id IN (SELECT s.user_id FROM sessions s WHERE s.last_seen_ip IN (:...ips))", { ips })));
        if (ipText && q)
            query.andWhere(new typeorm_1.Brackets((qb) => qb.where(`${(0, Sql_1.sqlLike)("user.username", ":q")}`, { q: searchPattern }).orWhere(`${(0, Sql_1.sqlLike)("user.global_name", ":q")}`, { q: searchPattern })));
    }
    else if (exactId) {
        if (BigInt(q) > 9223372036854775807n)
            throw new HTTPError_1.HTTPError("The user id is outside the supported range", 400);
        query.where("user.id = :id", { id: q });
    }
    else if (handle.discriminator) {
        query.where(`${(0, Sql_1.sqlLike)("user.username", ":q")}`, { q: searchPattern });
        query.andWhere("user.discriminator = :discriminator", { discriminator: handle.discriminator });
    }
    else if (q)
        query.where(new typeorm_1.Brackets((qb) => qb
            .where(`${(0, Sql_1.sqlLike)("user.username", ":q")}`, { q: searchPattern })
            .orWhere(`${(0, Sql_1.sqlLike)("user.global_name", ":q")}`, { q: searchPattern })
            .orWhere(`${(0, Sql_1.sqlLike)("user.email", ":q")}`, { q: searchPattern })));
    switch (filter) {
        case "disabled":
            query.andWhere("user.disabled = true");
            break;
        case "suspended":
            query.andWhere("user.suspended_until > :now", { now: new Date() });
            break;
        case "pending":
            query.andWhere("user.join_status = 'pending'");
            break;
        case "with_reason":
            query.andWhere("user.join_reason IS NOT NULL");
            break;
        case "bots":
            query.andWhere("user.bot = true");
            break;
        case "verified":
            query.andWhere("user.verified = true");
            break;
        case "unverified":
            query.andWhere("user.verified = false");
            break;
        default:
            break;
    }
    const clause = exactId ? null : (0, federatedAdmin_1.originClause)("user", origin);
    if (clause)
        query.andWhere(clause);
    return query;
};
exports.userSearchQuery = userSearchQuery;
router.get("/", (0, middlewares_1.route)({
    right: "VIEW_USERS",
    spacebarOnly: true,
    description: "Search users on this instance. `q` matches an exact id, an IP address, a handle such as `@name` or `name#1234`, or part of a username, display name or email. `ip` lists the accounts that registered on or signed in from an address.",
    query: {
        q: { type: "string", required: false },
        ip: { type: "string", required: false, description: "An IPv4 or IPv6 address" },
        filter: {
            type: "string",
            required: false,
            description: "all | disabled | suspended | pending | with_reason | bots | verified | unverified",
        },
        origin: {
            type: "string",
            required: false,
            description: "local (default) lists accounts of this instance, remote lists users of other instances stored here, all lists both. An exact id search ignores it",
        },
        sort: { type: "string", required: false, description: "newest (default), oldest or name" },
        limit: { type: "number", required: false },
        offset: { type: "number", required: false, description: "Up to 10,000. Use after past that" },
        after: { type: "string", required: false, description: "The next value of the previous page. It replaces offset and stays fast on any page" },
    },
}), async (req, res) => {
    const limit = Math.min(Math.max((0, exports.paginationQuery)(req.query.limit, "limit", 50), 1), 100);
    const after = (0, util_1.decodeCursor)(req.query.after, 2);
    const offset = after ? 0 : (0, util_1.listOffset)(req.query.offset);
    const order = USER_SORTS[(0, exports.scalarQuery)(req.query.sort, "sort", "newest")] ?? USER_SORTS.newest;
    const query = (0, exports.userSearchQuery)(req);
    const page = query.clone().select(exports.ADMIN_USER_COLUMNS.map((c) => `user.${c}`));
    if (after) {
        const { sql, params } = (0, util_1.keysetClause)(order, after.map((value, index) => (order[index][0] === "user.created_at" ? new Date(value) : value)));
        page.andWhere(sql, params);
    }
    const [rows, total] = await Promise.all([
        page
            .limit(limit + 1)
            .offset(offset)
            .getMany(),
        query.getCount(),
    ]);
    const { page: users, next } = (0, util_1.cursorPage)(rows, limit, (user) => (0, util_1.encodeCursor)(order.map(([column]) => (column === "user.created_at" ? new Date(user.created_at).toISOString() : String(user[column.slice(5)])))));
    res.json({ total, next, users: users.map(exports.pickAdminUser) });
});
exports.default = router;
//# sourceMappingURL=index.js.map