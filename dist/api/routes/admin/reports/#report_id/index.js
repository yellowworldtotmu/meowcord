"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const typeorm_1 = require("typeorm");
const HTTPError_1 = require("lambert-server/HTTPError");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const util_2 = require("@spacebar/api/util");
const router = (0, express_1.Router)({ mergeParams: true });
const findReport = (req) => database_1.Report.findOneOrFail({ where: { id: req.params.report_id } });
router.get("/", (0, middlewares_1.route)({
    right: "VIEW_MODERATION",
    spacebarOnly: true,
    description: "A single report with its reporter, target and snapshot",
}), async (req, res) => {
    const [report] = await (0, util_2.describeReports)([await findReport(req)], {
        ip: req.ip,
        userAgent: req.headers["user-agent"],
    });
    res.json(report);
});
router.patch("/", (0, middlewares_1.route)({
    right: "MODERATE_USERS",
    spacebarOnly: true,
    requestBody: "AdminReportUpdateSchema",
    description: "Resolve, dismiss or reopen a report, optionally deleting the reported message",
}), async (req, res) => {
    const body = req.body;
    const report = await findReport(req);
    if (body.delete_message) {
        if (!req.rights.has("MANAGE_MESSAGES"))
            throw new HTTPError_1.HTTPError("Deleting the reported message needs the MANAGE_MESSAGES right", 403);
        if (!report.message_id || !report.channel_id)
            throw new HTTPError_1.HTTPError("This report isn't about a message", 400);
        if (report.reported_user_id)
            await (0, util_2.assertCanActOnUser)(req, report.reported_user_id);
        const message = await database_1.Message.findOne({
            where: { id: report.message_id, channel_id: report.channel_id },
            select: { id: true },
        });
        if (message) {
            const channel = await database_1.Channel.findOne({
                where: { id: report.channel_id },
                select: { id: true, guild_id: true },
            });
            await database_1.Message.delete({ id: message.id, channel_id: report.channel_id });
            await (0, util_1.emitEvent)({
                event: "MESSAGE_DELETE",
                channel_id: report.channel_id,
                data: { id: message.id, channel_id: report.channel_id, guild_id: channel?.guild_id },
            });
            console.log(`[Admin] User ${req.user_id} deleted message ${message.id} from report ${report.id}`);
        }
    }
    const related = body.include_related && body.status && body.status !== "open" && (report.message_id || report.reported_user_id)
        ? await database_1.Report.find({
            where: report.message_id
                ? { message_id: report.message_id, status: "open" }
                : { reported_user_id: report.reported_user_id, message_id: (0, typeorm_1.IsNull)(), status: "open" },
        })
        : [];
    for (const entry of [report, ...related.filter((r) => r.id !== report.id)]) {
        if (body.resolution_note !== undefined)
            entry.resolution_note = body.resolution_note?.trim() || null;
        if (body.status !== undefined && body.status !== entry.status) {
            entry.status = body.status;
            entry.resolved_by = body.status === "open" ? null : req.user_id;
            entry.resolved_at = body.status === "open" ? null : new Date();
        }
        await entry.save();
    }
    const [described] = await (0, util_2.describeReports)([report], {
        ip: req.ip,
        userAgent: req.headers["user-agent"],
    });
    res.json(described);
});
exports.default = router;
//# sourceMappingURL=index.js.map