"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ConnectedAccount = void 0;
const tslib_1 = require("tslib");
const typeorm_1 = require("typeorm");
const BaseClass_1 = require("./BaseClass");
const User_1 = require("./User");
let ConnectedAccount = class ConnectedAccount extends BaseClass_1.BaseClass {
    external_id;
    user_id;
    user;
    friend_sync = false;
    name;
    revoked = false;
    show_activity = 0;
    type;
    verified = true;
    visibility = 0;
    integrations = [];
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    metadata_;
    metadata_visibility = 0;
    two_way_link = false;
    token_data;
    async revoke() {
        this.revoked = true;
        this.token_data = null;
        await this.save();
    }
};
exports.ConnectedAccount = ConnectedAccount;
tslib_1.__decorate([
    (0, typeorm_1.Column)(),
    tslib_1.__metadata("design:type", String)
], ConnectedAccount.prototype, "external_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    (0, typeorm_1.Index)("IDX_connected_accounts_user_id"),
    tslib_1.__metadata("design:type", String)
], ConnectedAccount.prototype, "user_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.JoinColumn)({ name: "user_id", foreignKeyConstraintName: "FK_connected_account_user_id" }),
    (0, typeorm_1.ManyToOne)(() => User_1.User, {
        onDelete: "CASCADE",
    }),
    tslib_1.__metadata("design:type", User_1.User)
], ConnectedAccount.prototype, "user", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ select: false }),
    tslib_1.__metadata("design:type", Boolean)
], ConnectedAccount.prototype, "friend_sync", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)(),
    tslib_1.__metadata("design:type", String)
], ConnectedAccount.prototype, "name", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ select: false }),
    tslib_1.__metadata("design:type", Boolean)
], ConnectedAccount.prototype, "revoked", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ select: false }),
    tslib_1.__metadata("design:type", Number)
], ConnectedAccount.prototype, "show_activity", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)(),
    tslib_1.__metadata("design:type", String)
], ConnectedAccount.prototype, "type", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)(),
    tslib_1.__metadata("design:type", Boolean)
], ConnectedAccount.prototype, "verified", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ select: false }),
    tslib_1.__metadata("design:type", Number)
], ConnectedAccount.prototype, "visibility", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "varchar", array: true }),
    tslib_1.__metadata("design:type", Array)
], ConnectedAccount.prototype, "integrations", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "jsonb", name: "metadata", nullable: true })
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    ,
    tslib_1.__metadata("design:type", Object)
], ConnectedAccount.prototype, "metadata_", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)(),
    tslib_1.__metadata("design:type", Number)
], ConnectedAccount.prototype, "metadata_visibility", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)(),
    tslib_1.__metadata("design:type", Boolean)
], ConnectedAccount.prototype, "two_way_link", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ select: false, nullable: true, type: "jsonb" }),
    tslib_1.__metadata("design:type", Object)
], ConnectedAccount.prototype, "token_data", void 0);
exports.ConnectedAccount = ConnectedAccount = tslib_1.__decorate([
    (0, typeorm_1.Entity)({
        name: "connected_accounts",
    })
], ConnectedAccount);
//# sourceMappingURL=ConnectedAccount.js.map