"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ipBanFilter = exports.serializeBan = exports.IP_BAN_KINDS = void 0;
exports.liftIpBans = liftIpBans;
const express_1 = require("express");
const HTTPError_1 = require("lambert-server/HTTPError");
const typeorm_1 = require("typeorm");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/api/util");
const index_1 = require("../../users/index");
const router = (0, express_1.Router)({ mergeParams: true });
exports.IP_BAN_KINDS = ["all", "explicit", "spread"];
const summarizeUser = (user) => user ? { id: String(user.id), username: user.username, discriminator: user.discriminator, global_name: user.global_name ?? null, avatar: user.avatar ?? null } : null;
const serializeBan = (ban) => ({
    id: ban.id,
    ip: (0, util_1.normalizeIp)(ban.ip_address),
    reason: ban.reason,
    created_at: ban.created_at,
    propagated: ban.is_from_other_instance_ban,
    user_id: ban.user_id ?? null,
    origin_ban_id: ban.origin_instance_ban_id ?? null,
});
exports.serializeBan = serializeBan;
const ipBanFilter = (kindValue, prefixValue) => {
    const kind = (0, index_1.scalarQuery)(kindValue, "kind", "all");
    if (!exports.IP_BAN_KINDS.includes(kind))
        throw new HTTPError_1.HTTPError("kind must be all, explicit or spread", 400);
    const prefix = (0, index_1.scalarQuery)(prefixValue, "q", "").trim().toLowerCase();
    if (prefix.length > 64 || !/^[0-9a-f.:]*$/.test(prefix))
        throw new HTTPError_1.HTTPError("q must be the start of an IP address", 400);
    const base = {
        is_allowlisted: false,
        ...(kind === "explicit" ? { is_from_other_instance_ban: false } : kind === "spread" ? { is_from_other_instance_ban: true } : {}),
    };
    const where = prefix
        ? [`${prefix}%`, `::ffff:${prefix}%`].map((pattern) => ({ ...base, ip_address: (0, typeorm_1.Like)(pattern) }))
        : [{ ...base, ip_address: (0, typeorm_1.Not)((0, typeorm_1.IsNull)()) }];
    return { kind, prefix, where };
};
exports.ipBanFilter = ipBanFilter;
async function liftIpBans(ids) {
    const valid = [...new Set(ids)].filter((id) => /^\d{1,20}$/.test(id));
    const bans = valid.length ? await database_1.InstanceBan.find({ where: { id: (0, typeorm_1.In)(valid), ip_address: (0, typeorm_1.Not)((0, typeorm_1.IsNull)()) } }) : [];
    let spread = 0;
    for (const ban of bans)
        spread += (await database_1.InstanceBan.delete({ origin_instance_ban_id: ban.id, is_from_other_instance_ban: true })).affected ?? 0;
    if (bans.length)
        await database_1.InstanceBan.delete({ id: (0, typeorm_1.In)(bans.map((ban) => ban.id)) });
    return { bans, spread };
}
router.get("/", (0, middlewares_1.route)({
    right: "VIEW_MODERATION",
    spacebarOnly: true,
    description: "Instance bans on IP addresses, newest first. `kind` is all, explicit for bans staff or a raid action made, or spread for bans that spread from another ban. `q` matches the start of an address. Each ban names the ban it spread from, the account it belongs to and how many bans it spread to.",
    query: {
        kind: { type: "string", required: false, description: "all | explicit | spread" },
        q: { type: "string", required: false, description: "The start of an address" },
        limit: { type: "number", required: false },
        offset: { type: "number", required: false },
    },
}), async (req, res) => {
    const { where } = (0, exports.ipBanFilter)(req.query.kind, req.query.q);
    const limit = Math.min(Math.max((0, index_1.paginationQuery)(req.query.limit, "limit", 50), 1), 100);
    const offset = (0, util_1.listOffset)(req.query.offset);
    const [[bans, total], explicit, spread] = await Promise.all([
        database_1.InstanceBan.findAndCount({ where, order: { created_at: "DESC", id: "DESC" }, take: limit, skip: offset }),
        database_1.InstanceBan.count({ where: { ip_address: (0, typeorm_1.Not)((0, typeorm_1.IsNull)()), is_allowlisted: false, is_from_other_instance_ban: false } }),
        database_1.InstanceBan.count({ where: { ip_address: (0, typeorm_1.Not)((0, typeorm_1.IsNull)()), is_allowlisted: false, is_from_other_instance_ban: true } }),
    ]);
    const originIds = [...new Set(bans.map((ban) => ban.origin_instance_ban_id).filter((id) => !!id))];
    const userIds = [...new Set(bans.map((ban) => ban.user_id).filter((id) => !!id))];
    const ownIds = bans.map((ban) => ban.id);
    const [origins, users, spreadCounts] = await Promise.all([
        originIds.length ? database_1.InstanceBan.find({ where: { id: (0, typeorm_1.In)(originIds) } }) : [],
        userIds.length ? database_1.User.find({ where: { id: (0, typeorm_1.In)(userIds) }, select: { id: true, username: true, discriminator: true, global_name: true, avatar: true } }) : [],
        ownIds.length
            ? database_1.InstanceBan.createQueryBuilder("ban")
                .select("ban.origin_instance_ban_id", "origin")
                .addSelect("COUNT(*)", "count")
                .where("ban.origin_instance_ban_id IN (:...ids)", { ids: ownIds })
                .groupBy("ban.origin_instance_ban_id")
                .getRawMany()
            : [],
    ]);
    const originById = new Map(origins.map((ban) => [String(ban.id), ban]));
    const userById = new Map(users.map((user) => [String(user.id), user]));
    const spreadById = new Map(spreadCounts.map((row) => [String(row.origin), Number(row.count)]));
    res.set("Cache-Control", "no-store");
    res.json({
        total,
        counts: { explicit, spread },
        bans: bans.map((ban) => {
            const origin = ban.origin_instance_ban_id ? originById.get(String(ban.origin_instance_ban_id)) : undefined;
            return {
                ...(0, exports.serializeBan)(ban),
                user: ban.user_id ? (summarizeUser(userById.get(String(ban.user_id))) ?? { id: String(ban.user_id) }) : null,
                origin: origin ? { id: origin.id, ip: (0, util_1.normalizeIp)(origin.ip_address) ?? null, user_id: origin.user_id ?? null, reason: origin.reason } : null,
                spread_count: spreadById.get(String(ban.id)) ?? 0,
            };
        }),
    });
});
router.post("/", (0, middlewares_1.route)({
    right: "MODERATE_USERS",
    spacebarOnly: true,
    requestBody: "AdminIpBanCreateSchema",
    description: "Ban an IP address. Registration and sign-in from it are refused, and existing tokens used from it stop working. An account that uses a token from a banned address gets an instance ban of its own.",
}), async (req, res) => {
    const body = req.body;
    const ip = (0, util_1.parseIp)(body.ip);
    if (!ip)
        throw new HTTPError_1.HTTPError("ip must be an IPv4 or IPv6 address", 400);
    if ((0, util_1.ipVariants)(ip).includes((0, util_1.normalizeIp)(req.ip) ?? ""))
        throw new HTTPError_1.HTTPError("You can't ban the address you are using", 400);
    if (database_1.InstanceBan.sharedAddress(ip))
        throw new HTTPError_1.HTTPError("Private, loopback, Cloudflare and other shared addresses can't be banned, because a reverse proxy, Cloudflare, a container network or the federation relay can make many people share them. If every account shows this address, set security.trustedProxies so the server sees real addresses.", 400);
    const existing = await database_1.InstanceBan.findOne({ where: (0, util_1.ipVariants)(ip).map((variant) => ({ ip_address: variant, is_allowlisted: false })) });
    if (existing)
        return res.json((0, exports.serializeBan)(existing));
    const ban = await database_1.InstanceBan.create({
        ip_address: ip,
        reason: body.reason?.trim() || `Banned from the admin dashboard by ${req.user?.username ?? req.user_id}`,
    }).save();
    console.log(`[Admin] User ${req.user_id} banned IP ${ip}`);
    res.status(201).json((0, exports.serializeBan)(ban));
});
exports.default = router;
//# sourceMappingURL=index.js.map