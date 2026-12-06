"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Report = void 0;
const tslib_1 = require("tslib");
const typeorm_1 = require("typeorm");
const BaseClass_1 = require("./BaseClass");
let Report = class Report extends BaseClass_1.BaseClass {
    type;
    status = "open";
    reporter_id;
    reported_user_id;
    guild_id;
    channel_id;
    message_id;
    application_id;
    stage_instance_id;
    guild_scheduled_event_id;
    widget_id;
    reason = "";
    breadcrumbs = [];
    elements = {};
    snapshot;
    created_at = new Date();
    resolved_by;
    resolved_at;
    resolution_note;
    violation_id;
};
exports.Report = Report;
tslib_1.__decorate([
    (0, typeorm_1.Column)(),
    tslib_1.__metadata("design:type", String)
], Report.prototype, "type", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ default: "open" }),
    tslib_1.__metadata("design:type", String)
], Report.prototype, "status", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "int8", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], Report.prototype, "reporter_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Index)("IDX_reports_reported_user_id"),
    (0, typeorm_1.Column)({ type: "int8", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], Report.prototype, "reported_user_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "int8", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], Report.prototype, "guild_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "int8", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], Report.prototype, "channel_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "int8", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], Report.prototype, "message_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "int8", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], Report.prototype, "application_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "int8", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], Report.prototype, "stage_instance_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "int8", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], Report.prototype, "guild_scheduled_event_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "varchar", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], Report.prototype, "widget_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "text", default: "" }),
    tslib_1.__metadata("design:type", String)
], Report.prototype, "reason", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "jsonb", default: [] }),
    tslib_1.__metadata("design:type", Array)
], Report.prototype, "breadcrumbs", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "jsonb", default: {} }),
    tslib_1.__metadata("design:type", Object)
], Report.prototype, "elements", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "jsonb", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], Report.prototype, "snapshot", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "timestamptz", default: () => "now()" }),
    tslib_1.__metadata("design:type", Date)
], Report.prototype, "created_at", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "int8", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], Report.prototype, "resolved_by", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "timestamptz", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], Report.prototype, "resolved_at", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "text", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], Report.prototype, "resolution_note", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "int8", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], Report.prototype, "violation_id", void 0);
exports.Report = Report = tslib_1.__decorate([
    (0, typeorm_1.Entity)({
        name: "reports",
    }),
    (0, typeorm_1.Index)("IDX_reports_status_created_at", ["status", "created_at"]),
    (0, typeorm_1.Index)("IDX_reports_resolved_at", ["resolved_at"])
], Report);
//# sourceMappingURL=Report.js.map