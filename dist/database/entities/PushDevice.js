"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.PushDevice = void 0;
const tslib_1 = require("tslib");
const typeorm_1 = require("typeorm");
const BaseClass_1 = require("./BaseClass");
const Session_1 = require("./Session");
const User_1 = require("./User");
let PushDevice = class PushDevice extends BaseClass_1.BaseClass {
    user_id;
    user;
    session_id;
    session;
    provider;
    token;
    keys;
    voip_provider;
    voip_token;
    created_at;
};
exports.PushDevice = PushDevice;
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "int8" }),
    (0, typeorm_1.Index)("IDX_push_devices_user_id"),
    tslib_1.__metadata("design:type", String)
], PushDevice.prototype, "user_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.JoinColumn)({ name: "user_id", foreignKeyConstraintName: "FK_push_device_user_id" }),
    (0, typeorm_1.ManyToOne)(() => User_1.User, { onDelete: "CASCADE" }),
    tslib_1.__metadata("design:type", User_1.User)
], PushDevice.prototype, "user", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: String, nullable: true }),
    tslib_1.__metadata("design:type", Object)
], PushDevice.prototype, "session_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.JoinColumn)({ name: "session_id", foreignKeyConstraintName: "FK_push_device_session_id" }),
    (0, typeorm_1.ManyToOne)(() => Session_1.Session, { onDelete: "CASCADE" }),
    tslib_1.__metadata("design:type", Session_1.Session)
], PushDevice.prototype, "session", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)(),
    tslib_1.__metadata("design:type", String)
], PushDevice.prototype, "provider", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "text" }),
    tslib_1.__metadata("design:type", String)
], PushDevice.prototype, "token", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "jsonb", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], PushDevice.prototype, "keys", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: String, nullable: true }),
    tslib_1.__metadata("design:type", Object)
], PushDevice.prototype, "voip_provider", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "text", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], PushDevice.prototype, "voip_token", void 0);
tslib_1.__decorate([
    (0, typeorm_1.CreateDateColumn)(),
    tslib_1.__metadata("design:type", Date)
], PushDevice.prototype, "created_at", void 0);
exports.PushDevice = PushDevice = tslib_1.__decorate([
    (0, typeorm_1.Entity)({
        name: "push_devices",
    }),
    (0, typeorm_1.Index)("UQ_push_devices_provider_token_user", ["provider", "token", "user_id"], { unique: true })
], PushDevice);
//# sourceMappingURL=PushDevice.js.map