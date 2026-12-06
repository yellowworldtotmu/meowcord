"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.UserViolation = void 0;
const tslib_1 = require("tslib");
const typeorm_1 = require("typeorm");
const BaseClass_1 = require("./BaseClass");
const User_1 = require("./User");
// a staff-issued violation, shown on the user's account standing page (discord calls these classifications)
let UserViolation = class UserViolation extends BaseClass_1.BaseClass {
    user_id;
    user;
    classification_type; // ClassificationType
    description;
    actions = [];
    flagged_content = [];
    // the staff member who issued it, kept even if they're later deleted
    issued_by;
    created_at = new Date();
    // clients treat a violation as active until this passes, so there's always one ("permanent" is far ahead)
    expires_at;
    appeal_status; // AppealStatusValue, null until the user appeals
    appealed_at;
    // what the user said when appealing: the reason they picked (0 didn't break the rules, 1 too strict,
    // 2 disagree with the penalty, 3 something else) and their own words
    appeal_signal;
    appeal_user_input;
    // the review dms sent to staff, so votes on them can be matched back and they can all be marked resolved
    appeal_review_messages = [];
    appeal_resolved_by;
};
exports.UserViolation = UserViolation;
tslib_1.__decorate([
    (0, typeorm_1.Index)("IDX_user_violation_user_id"),
    (0, typeorm_1.Column)(),
    tslib_1.__metadata("design:type", String)
], UserViolation.prototype, "user_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.JoinColumn)({ name: "user_id" }),
    (0, typeorm_1.ManyToOne)(() => User_1.User, { onDelete: "CASCADE" }),
    tslib_1.__metadata("design:type", User_1.User)
], UserViolation.prototype, "user", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "int" }),
    tslib_1.__metadata("design:type", Number)
], UserViolation.prototype, "classification_type", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "text" }),
    tslib_1.__metadata("design:type", String)
], UserViolation.prototype, "description", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "jsonb", default: [] }),
    tslib_1.__metadata("design:type", Array)
], UserViolation.prototype, "actions", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "jsonb", default: [] }),
    tslib_1.__metadata("design:type", Array)
], UserViolation.prototype, "flagged_content", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "int8", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], UserViolation.prototype, "issued_by", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "timestamptz", default: () => "now()" }),
    tslib_1.__metadata("design:type", Date)
], UserViolation.prototype, "created_at", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "timestamptz" }),
    tslib_1.__metadata("design:type", Date)
], UserViolation.prototype, "expires_at", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "int", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], UserViolation.prototype, "appeal_status", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "timestamptz", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], UserViolation.prototype, "appealed_at", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "int", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], UserViolation.prototype, "appeal_signal", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "text", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], UserViolation.prototype, "appeal_user_input", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "jsonb", default: [] }),
    tslib_1.__metadata("design:type", Array)
], UserViolation.prototype, "appeal_review_messages", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "int8", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], UserViolation.prototype, "appeal_resolved_by", void 0);
exports.UserViolation = UserViolation = tslib_1.__decorate([
    (0, typeorm_1.Entity)({
        name: "user_violations",
    })
], UserViolation);
//# sourceMappingURL=UserViolation.js.map