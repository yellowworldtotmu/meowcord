"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AutomodAppeal = void 0;
const tslib_1 = require("tslib");
const typeorm_1 = require("typeorm");
const BaseClass_1 = require("./BaseClass");
let AutomodAppeal = class AutomodAppeal extends BaseClass_1.BaseClass {
    created_at = new Date();
    user_id;
    username;
    restriction;
    restriction_key;
    action_id;
    rule;
    reason;
    message;
    status = "pending";
    resolved_at;
    resolved_by;
};
exports.AutomodAppeal = AutomodAppeal;
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "timestamptz", default: () => "now()" }),
    tslib_1.__metadata("design:type", Date)
], AutomodAppeal.prototype, "created_at", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "int8" }),
    tslib_1.__metadata("design:type", String)
], AutomodAppeal.prototype, "user_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "varchar", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], AutomodAppeal.prototype, "username", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "varchar" }),
    tslib_1.__metadata("design:type", String)
], AutomodAppeal.prototype, "restriction", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "varchar" }),
    tslib_1.__metadata("design:type", String)
], AutomodAppeal.prototype, "restriction_key", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "int8", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], AutomodAppeal.prototype, "action_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "varchar", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], AutomodAppeal.prototype, "rule", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "text" }),
    tslib_1.__metadata("design:type", String)
], AutomodAppeal.prototype, "reason", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "text" }),
    tslib_1.__metadata("design:type", String)
], AutomodAppeal.prototype, "message", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "varchar", default: "pending" }),
    tslib_1.__metadata("design:type", String)
], AutomodAppeal.prototype, "status", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "timestamptz", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], AutomodAppeal.prototype, "resolved_at", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "int8", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], AutomodAppeal.prototype, "resolved_by", void 0);
exports.AutomodAppeal = AutomodAppeal = tslib_1.__decorate([
    (0, typeorm_1.Entity)({
        name: "automod_appeals",
    }),
    (0, typeorm_1.Index)("IDX_automod_appeals_restriction", ["user_id", "restriction_key"], { unique: true }),
    (0, typeorm_1.Index)("IDX_automod_appeals_status", ["status", "created_at"])
], AutomodAppeal);
//# sourceMappingURL=AutomodAppeal.js.map