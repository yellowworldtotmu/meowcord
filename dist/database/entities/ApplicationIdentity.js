"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ApplicationIdentity = void 0;
const tslib_1 = require("tslib");
const typeorm_1 = require("typeorm");
const BaseClass_1 = require("./BaseClass");
const Application_1 = require("./Application");
const User_1 = require("./User");
// What an application knows about a user, shown in that application's profile widget.
let ApplicationIdentity = class ApplicationIdentity extends BaseClass_1.BaseClassWithoutId {
    application_id;
    application;
    user_id;
    user;
    username;
    data;
    updated_at;
};
exports.ApplicationIdentity = ApplicationIdentity;
tslib_1.__decorate([
    (0, typeorm_1.PrimaryColumn)({ type: "int8" }),
    tslib_1.__metadata("design:type", String)
], ApplicationIdentity.prototype, "application_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.JoinColumn)({
        name: "application_id",
        foreignKeyConstraintName: "FK_application_identity_application_id",
    }),
    (0, typeorm_1.ManyToOne)(() => Application_1.Application, { onDelete: "CASCADE" }),
    tslib_1.__metadata("design:type", Application_1.Application)
], ApplicationIdentity.prototype, "application", void 0);
tslib_1.__decorate([
    (0, typeorm_1.PrimaryColumn)({ type: "int8" }),
    (0, typeorm_1.Index)("IDX_application_identities_user_id"),
    tslib_1.__metadata("design:type", String)
], ApplicationIdentity.prototype, "user_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.JoinColumn)({ name: "user_id", foreignKeyConstraintName: "FK_application_identity_user_id" }),
    (0, typeorm_1.ManyToOne)(() => User_1.User, { onDelete: "CASCADE" }),
    tslib_1.__metadata("design:type", User_1.User)
], ApplicationIdentity.prototype, "user", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "varchar", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], ApplicationIdentity.prototype, "username", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "jsonb", default: {} }),
    tslib_1.__metadata("design:type", Object)
], ApplicationIdentity.prototype, "data", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "timestamp with time zone", default: () => "now()" }),
    tslib_1.__metadata("design:type", Date)
], ApplicationIdentity.prototype, "updated_at", void 0);
exports.ApplicationIdentity = ApplicationIdentity = tslib_1.__decorate([
    (0, typeorm_1.Entity)({ name: "application_identities" })
], ApplicationIdentity);
//# sourceMappingURL=ApplicationIdentity.js.map