"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AutomodAction = void 0;
const tslib_1 = require("tslib");
const typeorm_1 = require("typeorm");
const BaseClass_1 = require("./BaseClass");
let AutomodAction = class AutomodAction extends BaseClass_1.BaseClass {
    created_at = new Date();
    user_id;
    username;
    rule;
    list_id;
    list_name;
    term;
    matched;
    source;
    action;
    excerpt = "";
    guild_id;
    channel_id;
    message_id;
    report_id;
    suspended_until;
    deleted_messages = 0;
    violation_id;
    incident_id;
    reversed = false;
    reversed_at;
    reversed_by;
    reversal;
    would_action;
    confirmed_at;
    confirmed_by;
};
exports.AutomodAction = AutomodAction;
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "timestamptz", default: () => "now()" }),
    tslib_1.__metadata("design:type", Date)
], AutomodAction.prototype, "created_at", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Index)("IDX_automod_actions_user_id"),
    (0, typeorm_1.Column)({ type: "int8", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], AutomodAction.prototype, "user_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "varchar", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], AutomodAction.prototype, "username", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "varchar" }),
    tslib_1.__metadata("design:type", String)
], AutomodAction.prototype, "rule", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "varchar", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], AutomodAction.prototype, "list_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "varchar", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], AutomodAction.prototype, "list_name", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "varchar", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], AutomodAction.prototype, "term", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "varchar", nullable: true, select: false }),
    tslib_1.__metadata("design:type", Object)
], AutomodAction.prototype, "matched", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "varchar" }),
    tslib_1.__metadata("design:type", String)
], AutomodAction.prototype, "source", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "varchar" }),
    tslib_1.__metadata("design:type", String)
], AutomodAction.prototype, "action", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "text", default: "" }),
    tslib_1.__metadata("design:type", String)
], AutomodAction.prototype, "excerpt", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "int8", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], AutomodAction.prototype, "guild_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "int8", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], AutomodAction.prototype, "channel_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "int8", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], AutomodAction.prototype, "message_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "int8", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], AutomodAction.prototype, "report_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "timestamptz", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], AutomodAction.prototype, "suspended_until", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "int", default: 0 }),
    tslib_1.__metadata("design:type", Number)
], AutomodAction.prototype, "deleted_messages", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "int8", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], AutomodAction.prototype, "violation_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Index)("IDX_automod_actions_incident_id"),
    (0, typeorm_1.Column)({ type: "int8", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], AutomodAction.prototype, "incident_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ default: false }),
    tslib_1.__metadata("design:type", Boolean)
], AutomodAction.prototype, "reversed", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "timestamptz", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], AutomodAction.prototype, "reversed_at", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "int8", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], AutomodAction.prototype, "reversed_by", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "varchar", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], AutomodAction.prototype, "reversal", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "varchar", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], AutomodAction.prototype, "would_action", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "timestamptz", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], AutomodAction.prototype, "confirmed_at", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "int8", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], AutomodAction.prototype, "confirmed_by", void 0);
exports.AutomodAction = AutomodAction = tslib_1.__decorate([
    (0, typeorm_1.Entity)({
        name: "automod_actions",
    }),
    (0, typeorm_1.Index)("IDX_automod_actions_created_at", ["created_at"])
], AutomodAction);
//# sourceMappingURL=AutomodAction.js.map