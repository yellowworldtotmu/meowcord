"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.assertIpNotBanned = exports.isIpBanned = exports.sqlNormalizedIp = exports.ipVariants = exports.parseIp = exports.normalizeIp = void 0;
exports.ipBansFor = ipBansFor;
exports.listIps = listIps;
const node_net_1 = require("node:net");
const typeorm_1 = require("typeorm");
const HTTPError_1 = require("lambert-server/HTTPError");
const database_1 = require("@spacebar/database");
const Sql_1 = require("@spacebar/database/Sql");
const MAPPED_V4 = /^::ffff:(\d{1,3}(?:\.\d{1,3}){3})$/i;
const normalizeIp = (value) => {
    const ip = value?.trim();
    if (!ip)
        return null;
    return MAPPED_V4.exec(ip)?.[1] ?? ip;
};
exports.normalizeIp = normalizeIp;
const parseIp = (value) => {
    if (typeof value !== "string")
        return null;
    const ip = (0, exports.normalizeIp)(value);
    return ip && (0, node_net_1.isIP)(ip) ? ip : null;
};
exports.parseIp = parseIp;
const ipVariants = (value) => {
    const ip = (0, exports.normalizeIp)(value);
    if (!ip)
        return [];
    return (0, node_net_1.isIP)(ip) === 4 ? [ip, `::ffff:${ip}`] : [ip];
};
exports.ipVariants = ipVariants;
const sqlNormalizedIp = (column) => `CASE WHEN ${column} LIKE '::ffff:%.%' THEN substr(${column}, 8) ELSE ${column} END`;
exports.sqlNormalizedIp = sqlNormalizedIp;
const isIpBanned = async (value) => {
    const variants = value && !database_1.InstanceBan.sharedAddress(value) ? (0, exports.ipVariants)(value) : [];
    if (!variants.length)
        return false;
    const bans = await database_1.InstanceBan.find({ where: { ip_address: (0, typeorm_1.In)(variants), is_allowlisted: false } });
    return bans.some((ban) => database_1.InstanceBan.live(ban));
};
exports.isIpBanned = isIpBanned;
const assertIpNotBanned = async (value, message) => {
    if (await (0, exports.isIpBanned)(value))
        throw new HTTPError_1.HTTPError(message, 403);
};
exports.assertIpNotBanned = assertIpNotBanned;
const seenIps = () => `SELECT ${(0, exports.sqlNormalizedIp)('"registration_ip"')} AS ip, "id" AS user_id, "created_at" AS seen_at, 1 AS registered FROM "users" WHERE "registration_ip" IS NOT NULL
    UNION ALL
    SELECT ${(0, exports.sqlNormalizedIp)('"last_seen_ip"')} AS ip, "user_id", COALESCE("last_seen", "created_at") AS seen_at, 0 AS registered FROM "sessions" WHERE "last_seen_ip" IS NOT NULL`;
async function ipBansFor(ips) {
    const variants = [...new Set(ips.flatMap(exports.ipVariants))];
    const bans = variants.length ? await database_1.InstanceBan.find({ where: { ip_address: (0, typeorm_1.In)(variants), is_allowlisted: false }, select: { id: true, ip_address: true } }) : [];
    return new Map(bans.map((ban) => [(0, exports.normalizeIp)(ban.ip_address), ban.id]));
}
async function listIps(opts) {
    const database = (0, database_1.getDatabase)();
    if (!database)
        throw new HTTPError_1.HTTPError("Database unavailable", 503);
    if (opts.ips && !opts.ips.length)
        return { total: 0, ips: [] };
    const params = [];
    const placeholder = (value) => `$${params.push(value)}`;
    const conditions = [
        ...(opts.prefix ? [(0, Sql_1.sqlLike)("ip", placeholder(`${opts.prefix.replace(/[\\%_]/g, "\\$&")}%`))] : []),
        ...(opts.ips ? [`ip IN (${opts.ips.map(placeholder).join(", ")})`] : []),
    ];
    const filter = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
    const [counted] = await database.query(`WITH seen AS (${seenIps()}) SELECT COUNT(DISTINCT ip) AS total FROM seen ${filter}`, params);
    const rows = await database.query(`WITH seen AS (${seenIps()})
        SELECT ip, COUNT(DISTINCT user_id) AS accounts, COUNT(DISTINCT CASE WHEN registered = 1 THEN user_id END) AS registrations, MAX(seen_at) AS last_seen
        FROM seen ${filter}
        GROUP BY ip
        ORDER BY accounts DESC, last_seen DESC, ip
        LIMIT ${Math.trunc(opts.limit)} OFFSET ${Math.trunc(opts.offset)}`, params);
    const bans = await ipBansFor(rows.map((row) => row.ip));
    return {
        total: Number(counted?.total ?? 0),
        ips: rows.map((row) => ({
            ip: row.ip,
            accounts: Number(row.accounts),
            registrations: Number(row.registrations),
            last_seen: row.last_seen ? new Date(row.last_seen).toISOString() : null,
            ban_id: bans.get(row.ip) ?? null,
        })),
    };
}
//# sourceMappingURL=accountIps.js.map