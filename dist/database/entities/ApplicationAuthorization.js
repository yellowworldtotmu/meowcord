"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ApplicationAuthorization = void 0;
const tslib_1 = require("tslib");
const typeorm_1 = require("typeorm");
const BaseClass_1 = require("./BaseClass");
const User_1 = require("./User");
const Application_1 = require("./Application");
let ApplicationAuthorization = class ApplicationAuthorization extends BaseClass_1.BaseClass {
    user_id;
    user;
    application_id;
    application;
    scopes;
    integration_type;
    created_at;
};
exports.ApplicationAuthorization = ApplicationAuthorization;
tslib_1.__decorate([
    (0, typeorm_1.Column)(),
    tslib_1.__metadata("design:type", String)
], ApplicationAuthorization.prototype, "user_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.JoinColumn)({ name: "user_id", foreignKeyConstraintName: "FK_application_authorization_user_id" }),
    (0, typeorm_1.ManyToOne)(() => User_1.User, { onDelete: "CASCADE" }),
    tslib_1.__metadata("design:type", User_1.User)
], ApplicationAuthorization.prototype, "user", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)(),
    tslib_1.__metadata("design:type", String)
], ApplicationAuthorization.prototype, "application_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.JoinColumn)({
        name: "application_id",
        foreignKeyConstraintName: "FK_application_authorization_application_id",
    }),
    (0, typeorm_1.ManyToOne)(() => Application_1.Application, { onDelete: "CASCADE" }),
    tslib_1.__metadata("design:type", Application_1.Application)
], ApplicationAuthorization.prototype, "application", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "jsonb", default: [] }),
    tslib_1.__metadata("design:type", Array)
], ApplicationAuthorization.prototype, "scopes", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ default: 1 }),
    tslib_1.__metadata("design:type", Number)
], ApplicationAuthorization.prototype, "integration_type", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "timestamp with time zone", default: () => "now()" }),
    tslib_1.__metadata("design:type", Date)
], ApplicationAuthorization.prototype, "created_at", void 0);
exports.ApplicationAuthorization = ApplicationAuthorization = tslib_1.__decorate([
    (0, typeorm_1.Entity)({
        name: "application_authorizations",
    }),
    (0, typeorm_1.Unique)("UQ_application_authorization_user_application", ["user", "application"])
], ApplicationAuthorization);
//# sourceMappingURL=ApplicationAuthorization.js.map