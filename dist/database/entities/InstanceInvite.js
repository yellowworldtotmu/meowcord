"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.InstanceInviteUser = exports.InstanceInvite = void 0;
const tslib_1 = require("tslib");
const typeorm_1 = require("typeorm");
let InstanceInvite = class InstanceInvite extends typeorm_1.BaseEntity {
    code;
    creator_id;
    staff;
    note;
    max_uses;
    uses;
    created_at;
    expires_at;
    revoked_at;
    revoked_by;
};
exports.InstanceInvite = InstanceInvite;
tslib_1.__decorate([
    (0, typeorm_1.PrimaryColumn)({ type: "varchar" }),
    tslib_1.__metadata("design:type", String)
], InstanceInvite.prototype, "code", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "int8", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], InstanceInvite.prototype, "creator_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "boolean", default: false }),
    tslib_1.__metadata("design:type", Boolean)
], InstanceInvite.prototype, "staff", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "varchar", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], InstanceInvite.prototype, "note", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "int", default: 1 }),
    tslib_1.__metadata("design:type", Number)
], InstanceInvite.prototype, "max_uses", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "int", default: 0 }),
    tslib_1.__metadata("design:type", Number)
], InstanceInvite.prototype, "uses", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "timestamptz" }),
    tslib_1.__metadata("design:type", Date)
], InstanceInvite.prototype, "created_at", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "timestamptz", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], InstanceInvite.prototype, "expires_at", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "timestamptz", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], InstanceInvite.prototype, "revoked_at", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "int8", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], InstanceInvite.prototype, "revoked_by", void 0);
exports.InstanceInvite = InstanceInvite = tslib_1.__decorate([
    (0, typeorm_1.Entity)({ name: "instance_invites" }),
    (0, typeorm_1.Index)("IDX_instance_invites_creator", ["creator_id"])
], InstanceInvite);
let InstanceInviteUser = class InstanceInviteUser extends typeorm_1.BaseEntity {
    user_id;
    invite_code;
    inviter_id;
    joined_at;
    bonus_invites;
};
exports.InstanceInviteUser = InstanceInviteUser;
tslib_1.__decorate([
    (0, typeorm_1.PrimaryColumn)({ type: "int8" }),
    tslib_1.__metadata("design:type", String)
], InstanceInviteUser.prototype, "user_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "varchar", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], InstanceInviteUser.prototype, "invite_code", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "int8", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], InstanceInviteUser.prototype, "inviter_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "timestamptz", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], InstanceInviteUser.prototype, "joined_at", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "int", default: 0 }),
    tslib_1.__metadata("design:type", Number)
], InstanceInviteUser.prototype, "bonus_invites", void 0);
exports.InstanceInviteUser = InstanceInviteUser = tslib_1.__decorate([
    (0, typeorm_1.Entity)({ name: "instance_invite_users" }),
    (0, typeorm_1.Index)("IDX_instance_invite_users_inviter", ["inviter_id"]),
    (0, typeorm_1.Index)("IDX_instance_invite_users_code", ["invite_code"])
], InstanceInviteUser);
//# sourceMappingURL=InstanceInvite.js.map