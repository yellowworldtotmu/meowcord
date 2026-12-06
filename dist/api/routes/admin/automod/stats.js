"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const index_1 = require("./index");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({
    right: "VIEW_MODERATION",
    spacebarOnly: true,
    description: "Hits per rule over the last `days` days (30 by default), with how many were dry runs and how many a moderator undid, marked as a false positive, marked as not a match or confirmed. `false_positive_rate` is undone hits divided by reviewed hits, or null when nobody reviewed any. `pending_appeals` counts appeals nobody has decided yet.",
    query: { days: { type: "number", required: false } },
}), async (req, res) => {
    const days = Math.min(Math.max(Math.round(Number(req.query.days) || 30), 1), 365);
    const rows = await database_1.AutomodAction.createQueryBuilder("a")
        .select("a.rule", "rule")
        .addSelect("COUNT(*)", "hits")
        .addSelect("SUM(CASE WHEN a.action = :logged THEN 1 ELSE 0 END)", "logged")
        .addSelect("SUM(CASE WHEN a.reversed = :yes THEN 1 ELSE 0 END)", "undone")
        .addSelect("SUM(CASE WHEN a.reversal = :notMatch THEN 1 ELSE 0 END)", "not_a_match")
        .addSelect("SUM(CASE WHEN a.reversal = :falsePositive THEN 1 ELSE 0 END)", "false_positive")
        .addSelect("SUM(CASE WHEN a.would_action IS NOT NULL THEN 1 ELSE 0 END)", "dry_run")
        .addSelect("SUM(CASE WHEN a.confirmed_at IS NOT NULL THEN 1 ELSE 0 END)", "confirmed")
        .where("a.created_at > :since", { since: new Date(Date.now() - days * 24 * 60 * 60 * 1000) })
        .setParameters({ logged: "log", yes: true, notMatch: "not_a_match", falsePositive: "false_positive" })
        .groupBy("a.rule")
        .getRawMany();
    const rules = index_1.RULES.map((rule) => {
        const row = rows.find((entry) => entry.rule === rule);
        const hits = Number(row?.hits ?? 0);
        const undone = Number(row?.undone ?? 0);
        const confirmed = Number(row?.confirmed ?? 0);
        const reviewed = undone + confirmed;
        return {
            rule,
            hits,
            logged: Number(row?.logged ?? 0),
            undone,
            not_a_match: Number(row?.not_a_match ?? 0),
            false_positive: Number(row?.false_positive ?? 0),
            dry_run: Number(row?.dry_run ?? 0),
            confirmed,
            false_positive_rate: reviewed ? Math.round((undone / reviewed) * 1000) / 1000 : null,
        };
    });
    res.json({ days, rules, pending_appeals: await database_1.AutomodAppeal.count({ where: { status: "pending" } }) });
});
exports.default = router;
//# sourceMappingURL=stats.js.map