"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/api/util");
const HTTPError_1 = require("lambert-server/HTTPError");
const router = (0, express_1.Router)({ mergeParams: true });
router.post("/", (0, middlewares_1.route)({
    right: "MODERATE_USERS",
    spacebarOnly: true,
    requestBody: "AdminViolationCreateSchema",
    description: "Issue a violation to the reported user and mark the report resolved",
}), async (req, res) => {
    const report = await database_1.Report.findOneOrFail({ where: { id: req.params.report_id } });
    if (!report.reported_user_id)
        throw new HTTPError_1.HTTPError("This report isn't about a user.", 400);
    await (0, util_1.assertCanActOnUser)(req, report.reported_user_id);
    const snapshot = report.snapshot;
    const flagged = snapshot && report.message_id
        ? [
            {
                id: report.message_id,
                content: snapshot.content ?? "",
                attachments: (snapshot.attachments ?? []).map((a) => ({
                    id: a.id ?? null,
                    url: a.url,
                    filename: a.filename,
                })),
            },
        ]
        : [];
    const violation = await (0, util_1.issueViolation)(report.reported_user_id, req.body, req.user_id, flagged);
    const related = await database_1.Report.find({
        where: report.message_id ? { message_id: report.message_id, status: "open" } : { reported_user_id: report.reported_user_id, type: report.type, status: "open" },
    });
    for (const entry of [report, ...related.filter((r) => r.id !== report.id)]) {
        entry.status = "resolved";
        entry.resolved_by = req.user_id;
        entry.resolved_at = new Date();
        entry.violation_id = violation.id;
        await entry.save();
    }
    const [described] = await (0, util_1.describeReports)([report], {
        ip: req.ip,
        userAgent: req.headers["user-agent"],
    });
    res.status(201).json(described);
});
exports.default = router;
//# sourceMappingURL=violation.js.map