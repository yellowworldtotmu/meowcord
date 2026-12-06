"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.publicRaidUser = exports.RAID_RULES = void 0;
exports.serializeIncidents = serializeIncidents;
const express_1 = require("express");
const typeorm_1 = require("typeorm");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/api/util");
const router = (0, express_1.Router)({ mergeParams: true });
exports.RAID_RULES = ["everyone_spam", "mention_spam", "flood", "duplicate", "link_spam", "new_account_burst", "join_raid", "mention_raid", "dm_raid"];
const USER_FIELDS = {
    id: true,
    username: true,
    discriminator: true,
    global_name: true,
    avatar: true,
    suspended_until: true,
    disabled: true,
    federated_instance: true,
    created_at: true,
};
const publicRaidUser = (user) => ({
    id: user.id,
    username: user.username,
    discriminator: user.discriminator,
    global_name: user.global_name ?? null,
    avatar: user.avatar ?? null,
    created_at: user.created_at,
    suspended_until: user.suspended_until ?? null,
    disabled: user.disabled,
    federated_instance: user.federated_instance ?? null,
});
exports.publicRaidUser = publicRaidUser;
async function serializeIncidents(incidents, sample = 5) {
    const guildIds = [...new Set(incidents.map((incident) => incident.guild_id).filter((id) => !!id))];
    const userIds = [...new Set(incidents.flatMap((incident) => (incident.user_ids ?? []).slice(0, sample)))];
    const [guilds, users] = await Promise.all([
        guildIds.length ? database_1.Guild.find({ where: { id: (0, typeorm_1.In)(guildIds) }, select: { id: true, name: true, icon: true } }) : [],
        userIds.length ? database_1.User.find({ where: { id: (0, typeorm_1.In)(userIds) }, select: USER_FIELDS }) : [],
    ]);
    return incidents.map((incident) => {
        const guild = guilds.find((entry) => entry.id === incident.guild_id);
        return {
            id: incident.id,
            kind: incident.kind,
            guild: incident.guild_id ? { id: incident.guild_id, name: guild?.name ?? null, icon: guild?.icon ?? null } : null,
            started_at: incident.started_at,
            last_event_at: incident.last_event_at,
            ended_at: incident.ended_at ?? null,
            live: (0, util_1.incidentLive)(incident),
            user_count: incident.user_ids?.length ?? 0,
            event_count: incident.event_count,
            deleted_messages: incident.deleted_messages,
            invite_code: incident.invite_code ?? null,
            details: incident.details ?? {},
            actions: incident.actions ?? [],
            users: (incident.user_ids ?? [])
                .slice(0, sample)
                .map((id) => users.find((user) => user.id === id))
                .filter((user) => !!user)
                .map(exports.publicRaidUser),
        };
    });
}
router.get("/", (0, middlewares_1.route)({
    right: "VIEW_MODERATION",
    spacebarOnly: true,
    description: "Live raid and spam incidents across servers, recent ones newest first, and the accounts automod acted on most in the last `days` days",
    query: {
        limit: { type: "number", required: false },
        offset: { type: "number", required: false },
        days: { type: "number", required: false },
    },
}), async (req, res) => {
    const limit = Math.min(Math.max(Number(req.query.limit) || 25, 1), 100);
    const offset = Math.max(Number(req.query.offset) || 0, 0);
    const days = Math.min(Math.max(Number(req.query.days) || 7, 1), 90);
    const now = Date.now();
    const since = new Date(now - days * 24 * 60 * 60 * 1000);
    const [live, [recent, total], offenderRows] = await Promise.all([
        database_1.RaidIncident.find({ where: { ended_at: (0, typeorm_1.IsNull)(), last_event_at: (0, typeorm_1.MoreThan)(new Date(now - util_1.INCIDENT_IDLE_MS)) }, order: { last_event_at: "DESC" }, take: 50 }),
        database_1.RaidIncident.findAndCount({ where: { last_event_at: (0, typeorm_1.MoreThan)(since) }, order: { last_event_at: "DESC", id: "DESC" }, take: limit, skip: offset }),
        database_1.AutomodAction.createQueryBuilder("a")
            .select("a.user_id", "user_id")
            .addSelect("COUNT(*)", "count")
            .addSelect("MAX(a.created_at)", "last_at")
            .addSelect("COUNT(DISTINCT a.incident_id)", "incidents")
            .where("a.created_at > :since", { since })
            .andWhere("a.user_id IS NOT NULL")
            .andWhere("a.rule IN (:...rules)", { rules: exports.RAID_RULES })
            .groupBy("a.user_id")
            .orderBy("count", "DESC")
            .addOrderBy("last_at", "DESC")
            .limit(25)
            .getRawMany(),
    ]);
    const offenderIds = offenderRows.map((row) => String(row.user_id));
    const [users, rules] = await Promise.all([
        offenderIds.length ? database_1.User.find({ where: { id: (0, typeorm_1.In)(offenderIds) }, select: USER_FIELDS }) : [],
        offenderIds.length
            ? database_1.AutomodAction.createQueryBuilder("a")
                .select("a.user_id", "user_id")
                .addSelect("a.rule", "rule")
                .addSelect("COUNT(*)", "count")
                .where("a.created_at > :since", { since })
                .andWhere("a.user_id IN (:...ids)", { ids: offenderIds })
                .andWhere("a.rule IN (:...rules)", { rules: exports.RAID_RULES })
                .groupBy("a.user_id")
                .addGroupBy("a.rule")
                .getRawMany()
            : [],
    ]);
    res.set("Cache-Control", "no-store");
    res.json({
        live: await serializeIncidents(live),
        recent: { total, incidents: await serializeIncidents(recent) },
        offenders: offenderRows.map((row) => {
            const user = users.find((entry) => entry.id === String(row.user_id));
            return {
                user_id: String(row.user_id),
                user: user ? (0, exports.publicRaidUser)(user) : null,
                count: Number(row.count),
                incidents: Number(row.incidents),
                last_at: row.last_at,
                rules: Object.fromEntries(rules.filter((entry) => String(entry.user_id) === String(row.user_id)).map((entry) => [entry.rule, Number(entry.count)])),
            };
        }),
    });
});
exports.default = router;
//# sourceMappingURL=index.js.map