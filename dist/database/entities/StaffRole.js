"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.StaffRoleMember = exports.StaffRole = void 0;
const tslib_1 = require("tslib");
const typeorm_1 = require("typeorm");
const BaseClass_1 = require("./BaseClass");
const User_1 = require("./User");
let StaffRole = class StaffRole extends BaseClass_1.BaseClass {
    name;
    color;
    rights = "0";
    position = 0;
    show_badge = false;
    created_at = new Date();
};
exports.StaffRole = StaffRole;
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "varchar" }),
    tslib_1.__metadata("design:type", String)
], StaffRole.prototype, "name", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "int", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], StaffRole.prototype, "color", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "bigint", default: "0" }),
    tslib_1.__metadata("design:type", String)
], StaffRole.prototype, "rights", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "int", default: 0 }),
    tslib_1.__metadata("design:type", Number)
], StaffRole.prototype, "position", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "boolean", default: false }),
    tslib_1.__metadata("design:type", Boolean)
], StaffRole.prototype, "show_badge", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "timestamptz", default: () => "now()" }),
    tslib_1.__metadata("design:type", Date)
], StaffRole.prototype, "created_at", void 0);
exports.StaffRole = StaffRole = tslib_1.__decorate([
    (0, typeorm_1.Entity)({
        name: "staff_roles",
    })
], StaffRole);
let StaffRoleMember = class StaffRoleMember extends BaseClass_1.BaseClassWithoutId {
    user_id;
    user;
    role_id;
    role;
    assigned_by;
    assigned_at = new Date();
};
exports.StaffRoleMember = StaffRoleMember;
tslib_1.__decorate([
    (0, typeorm_1.PrimaryColumn)({ type: "int8" }),
    tslib_1.__metadata("design:type", String)
], StaffRoleMember.prototype, "user_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.JoinColumn)({ name: "user_id", foreignKeyConstraintName: "FK_staff_role_members_user_id" }),
    (0, typeorm_1.ManyToOne)(() => User_1.User, { onDelete: "CASCADE" }),
    tslib_1.__metadata("design:type", User_1.User)
], StaffRoleMember.prototype, "user", void 0);
tslib_1.__decorate([
    (0, typeorm_1.PrimaryColumn)({ type: "int8" }),
    (0, typeorm_1.Index)("IDX_staff_role_members_role_id"),
    tslib_1.__metadata("design:type", String)
], StaffRoleMember.prototype, "role_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.JoinColumn)({ name: "role_id", foreignKeyConstraintName: "FK_staff_role_members_role_id" }),
    (0, typeorm_1.ManyToOne)(() => StaffRole, { onDelete: "CASCADE" }),
    tslib_1.__metadata("design:type", StaffRole)
], StaffRoleMember.prototype, "role", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "int8", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], StaffRoleMember.prototype, "assigned_by", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "timestamptz", default: () => "now()" }),
    tslib_1.__metadata("design:type", Date)
], StaffRoleMember.prototype, "assigned_at", void 0);
exports.StaffRoleMember = StaffRoleMember = tslib_1.__decorate([
    (0, typeorm_1.Entity)({
        name: "staff_role_members",
    })
], StaffRoleMember);
//# sourceMappingURL=StaffRole.js.map