"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ApplicationTester = exports.ApplicationTesterState = void 0;
const tslib_1 = require("tslib");
const typeorm_1 = require("typeorm");
const BaseClass_1 = require("./BaseClass");
const Application_1 = require("./Application");
const User_1 = require("./User");
var ApplicationTesterState;
(function (ApplicationTesterState) {
    ApplicationTesterState[ApplicationTesterState["INVITED"] = 1] = "INVITED";
    ApplicationTesterState[ApplicationTesterState["ACCEPTED"] = 2] = "ACCEPTED";
})(ApplicationTesterState || (exports.ApplicationTesterState = ApplicationTesterState = {}));
let ApplicationTester = class ApplicationTester extends BaseClass_1.BaseClassWithoutId {
    application_id;
    application;
    user_id;
    user;
    state;
    created_at;
};
exports.ApplicationTester = ApplicationTester;
tslib_1.__decorate([
    (0, typeorm_1.PrimaryColumn)({ type: "int8" }),
    tslib_1.__metadata("design:type", String)
], ApplicationTester.prototype, "application_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.JoinColumn)({
        name: "application_id",
        foreignKeyConstraintName: "FK_application_tester_application_id",
    }),
    (0, typeorm_1.ManyToOne)(() => Application_1.Application, { onDelete: "CASCADE" }),
    tslib_1.__metadata("design:type", Application_1.Application)
], ApplicationTester.prototype, "application", void 0);
tslib_1.__decorate([
    (0, typeorm_1.PrimaryColumn)({ type: "int8" }),
    (0, typeorm_1.Index)("IDX_application_testers_user_id"),
    tslib_1.__metadata("design:type", String)
], ApplicationTester.prototype, "user_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.JoinColumn)({ name: "user_id", foreignKeyConstraintName: "FK_application_tester_user_id" }),
    (0, typeorm_1.ManyToOne)(() => User_1.User, { onDelete: "CASCADE" }),
    tslib_1.__metadata("design:type", User_1.User)
], ApplicationTester.prototype, "user", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "int", default: ApplicationTesterState.ACCEPTED }),
    tslib_1.__metadata("design:type", Number)
], ApplicationTester.prototype, "state", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "timestamp with time zone", default: () => "now()" }),
    tslib_1.__metadata("design:type", Date)
], ApplicationTester.prototype, "created_at", void 0);
exports.ApplicationTester = ApplicationTester = tslib_1.__decorate([
    (0, typeorm_1.Entity)({ name: "application_testers" })
], ApplicationTester);
//# sourceMappingURL=ApplicationTester.js.map