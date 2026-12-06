"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.adminCounts = exports.ADMIN_COUNTS_TTL_MS = void 0;
exports.cachedAsync = cachedAsync;
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const typeorm_1 = require("typeorm");
exports.ADMIN_COUNTS_TTL_MS = 30000;
function cachedAsync(load, ttl, now = Date.now) {
    let cached;
    let pending;
    return async () => {
        if (cached && now() < cached.expires)
            return cached;
        if (!pending) {
            pending = load()
                .then((value) => {
                const sampled = now();
                return (cached = {
                    value,
                    sampled_at: new Date(sampled).toISOString(),
                    expires: sampled + ttl,
                });
            })
                .finally(() => {
                pending = undefined;
            });
        }
        return pending;
    };
}
exports.adminCounts = cachedAsync(async () => {
    const [users, remote_users, guilds, remote_guilds, messages, members, disabled_users, open_incidents, open_reports, online] = await Promise.all([
        database_1.User.count({ where: { bot: false, federated_instance: (0, typeorm_1.IsNull)() } }),
        database_1.User.count({ where: { federated_instance: (0, typeorm_1.Not)((0, typeorm_1.IsNull)()) } }),
        database_1.Guild.count({ where: { federated_instance: (0, typeorm_1.IsNull)() } }),
        database_1.Guild.count({ where: { federated_instance: (0, typeorm_1.Not)((0, typeorm_1.IsNull)()) } }),
        database_1.Message.count(),
        database_1.Member.count(),
        database_1.User.count({ where: { disabled: true, federated_instance: (0, typeorm_1.IsNull)() } }),
        database_1.StatusIncident.count({ where: { status: (0, typeorm_1.Not)((0, typeorm_1.In)(database_1.RESOLVED_INCIDENT_STATES)) } }),
        database_1.Report.count({ where: { status: "open" } }),
        database_1.Session.createQueryBuilder("session")
            .select("COUNT(DISTINCT session.user_id)", "online")
            .where("session.status <> :offline", { offline: "offline" })
            .andWhere("session.is_admin_session = :admin", { admin: false })
            .andWhere("session.last_seen > :since", { since: new Date(Date.now() - util_1.PRESENCE_STALE_AFTER_MS) })
            .getRawOne()
            .then((row) => Number(row?.online ?? 0)),
    ]);
    return { users, remote_users, guilds, remote_guilds, messages, members, disabled_users, open_incidents, open_reports, online };
}, exports.ADMIN_COUNTS_TTL_MS);
//# sourceMappingURL=adminCounts.js.map