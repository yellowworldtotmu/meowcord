"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/api/util");
const router = (0, express_1.Router)({ mergeParams: true });
const STATUSES = ["open", "resolved", "dismissed"];
router.get("/", (0, middlewares_1.route)({
    right: "VIEW_MODERATION",
    spacebarOnly: true,
    description: "The report queue, newest first. `status` is open, resolved, dismissed or all.",
    query: {
        status: { type: "string", required: false },
        user_id: { type: "string", required: false, description: "Only reports against this user" },
        limit: { type: "number", required: false },
        offset: { type: "number", required: false },
    },
}), async (req, res) => {
    const status = String(req.query.status ?? "open");
    const limit = Math.min(Math.max(Number(req.query.limit) || 50, 1), 100);
    const offset = (0, util_1.listOffset)(req.query.offset);
    const userId = /^\d{1,20}$/.test(String(req.query.user_id ?? "")) ? String(req.query.user_id) : undefined;
    const where = {
        ...(STATUSES.includes(status) ? { status: status } : {}),
        ...(userId ? { reported_user_id: userId } : {}),
    };
    const [[reports, total], counts] = await Promise.all([
        database_1.Report.findAndCount({ where, order: { created_at: "DESC" }, take: limit, skip: offset }),
        database_1.Report.createQueryBuilder("r").select("r.status", "status").addSelect("COUNT(*)", "count").groupBy("r.status").getRawMany(),
    ]);
    res.json({
        total,
        counts: Object.fromEntries(STATUSES.map((s) => [s, Number(counts.find((c) => c.status === s)?.count ?? 0)])),
        reports: await (0, util_1.describeReports)(reports, { ip: req.ip, userAgent: req.headers["user-agent"] }),
    });
});
exports.default = router;
//# sourceMappingURL=index.js.map