"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.OAuth2Token = void 0;
const tslib_1 = require("tslib");
const typeorm_1 = require("typeorm");
const BaseClass_1 = require("./BaseClass");
const User_1 = require("./User");
const Application_1 = require("./Application");
const ApplicationAuthorization_1 = require("./ApplicationAuthorization");
let OAuth2Token = class OAuth2Token extends BaseClass_1.BaseClass {
    user_id;
    user;
    application_id;
    application;
    authorization_id;
    authorization;
    scopes;
    access_token_hash;
    refresh_token_hash;
    code_hash;
    expires_at;
    created_at;
};
exports.OAuth2Token = OAuth2Token;
tslib_1.__decorate([
    (0, typeorm_1.Column)(),
    tslib_1.__metadata("design:type", String)
], OAuth2Token.prototype, "user_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.JoinColumn)({ name: "user_id", foreignKeyConstraintName: "FK_oauth2_token_user_id" }),
    (0, typeorm_1.ManyToOne)(() => User_1.User, { onDelete: "CASCADE" }),
    tslib_1.__metadata("design:type", User_1.User)
], OAuth2Token.prototype, "user", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)(),
    tslib_1.__metadata("design:type", String)
], OAuth2Token.prototype, "application_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.JoinColumn)({
        name: "application_id",
        foreignKeyConstraintName: "FK_oauth2_token_application_id",
    }),
    (0, typeorm_1.ManyToOne)(() => Application_1.Application, { onDelete: "CASCADE" }),
    tslib_1.__metadata("design:type", Application_1.Application)
], OAuth2Token.prototype, "application", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    tslib_1.__metadata("design:type", String)
], OAuth2Token.prototype, "authorization_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.JoinColumn)({
        name: "authorization_id",
        foreignKeyConstraintName: "FK_oauth2_token_authorization_id",
    }),
    (0, typeorm_1.ManyToOne)(() => ApplicationAuthorization_1.ApplicationAuthorization, { onDelete: "CASCADE", nullable: true }),
    tslib_1.__metadata("design:type", ApplicationAuthorization_1.ApplicationAuthorization)
], OAuth2Token.prototype, "authorization", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "jsonb", default: [] }),
    tslib_1.__metadata("design:type", Array)
], OAuth2Token.prototype, "scopes", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Index)("IDX_oauth2_token_access_token_hash", { unique: true }),
    (0, typeorm_1.Column)(),
    tslib_1.__metadata("design:type", String)
], OAuth2Token.prototype, "access_token_hash", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Index)("IDX_oauth2_token_refresh_token_hash", { unique: true }),
    (0, typeorm_1.Column)({ type: "varchar", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], OAuth2Token.prototype, "refresh_token_hash", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Index)("IDX_oauth2_token_code_hash", { unique: true }),
    (0, typeorm_1.Column)({ type: "varchar", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], OAuth2Token.prototype, "code_hash", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "timestamp with time zone" }),
    tslib_1.__metadata("design:type", Date)
], OAuth2Token.prototype, "expires_at", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "timestamp with time zone", default: () => "now()" }),
    tslib_1.__metadata("design:type", Date)
], OAuth2Token.prototype, "created_at", void 0);
exports.OAuth2Token = OAuth2Token = tslib_1.__decorate([
    (0, typeorm_1.Entity)({
        name: "oauth2_tokens",
    }),
    (0, typeorm_1.Index)("IDX_oauth2_token_user_application", ["user_id", "application_id"])
], OAuth2Token);
//# sourceMappingURL=OAuth2Token.js.map