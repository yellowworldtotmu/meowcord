"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Webhook = void 0;
const tslib_1 = require("tslib");
const typeorm_1 = require("typeorm");
const Application_1 = require("./Application");
const BaseClass_1 = require("./BaseClass");
const Channel_1 = require("./Channel");
const Guild_1 = require("./Guild");
const User_1 = require("./User");
const schemas_1 = require("@spacebar/schemas");
let Webhook = class Webhook extends BaseClass_1.BaseClass {
    type;
    name;
    avatar;
    token;
    guild_id;
    guild;
    channel_id;
    channel;
    application_id;
    application;
    user_id;
    user;
    source_guild_id;
    source_guild;
    source_channel_id;
    source_channel;
    url;
    toMessageWebhook() {
        return {
            type: this.type,
            name: this.name,
            avatar: this.avatar,
            user_id: this.user_id,
            application_id: this.application_id,
            source_guild_id: this.source_guild_id,
            source_channel_id: this.source_channel_id,
        };
    }
};
exports.Webhook = Webhook;
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "int" }),
    tslib_1.__metadata("design:type", Number)
], Webhook.prototype, "type", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    tslib_1.__metadata("design:type", String)
], Webhook.prototype, "name", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    tslib_1.__metadata("design:type", String)
], Webhook.prototype, "avatar", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    tslib_1.__metadata("design:type", String)
], Webhook.prototype, "token", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    (0, typeorm_1.Index)("IDX_webhooks_guild_id"),
    tslib_1.__metadata("design:type", String)
], Webhook.prototype, "guild_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.JoinColumn)({ name: "guild_id", foreignKeyConstraintName: "FK_webhook_guild_id" }),
    (0, typeorm_1.ManyToOne)(() => Guild_1.Guild, {
        onDelete: "CASCADE",
    }),
    tslib_1.__metadata("design:type", Guild_1.Guild)
], Webhook.prototype, "guild", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    (0, typeorm_1.Index)("IDX_webhooks_channel_id"),
    tslib_1.__metadata("design:type", String)
], Webhook.prototype, "channel_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.JoinColumn)({ name: "channel_id", foreignKeyConstraintName: "FK_webhook_channel_id" }),
    (0, typeorm_1.ManyToOne)(() => Channel_1.Channel, {
        onDelete: "CASCADE",
    }),
    tslib_1.__metadata("design:type", Channel_1.Channel)
], Webhook.prototype, "channel", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    tslib_1.__metadata("design:type", String)
], Webhook.prototype, "application_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.JoinColumn)({ name: "application_id", foreignKeyConstraintName: "FK_webhook_application_id" }),
    (0, typeorm_1.ManyToOne)(() => Application_1.Application, {
        onDelete: "CASCADE",
    }),
    tslib_1.__metadata("design:type", Application_1.Application)
], Webhook.prototype, "application", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    tslib_1.__metadata("design:type", String)
], Webhook.prototype, "user_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.JoinColumn)({ name: "user_id", foreignKeyConstraintName: "FK_webhook_user_id" }),
    (0, typeorm_1.ManyToOne)(() => User_1.User, {
        onDelete: "CASCADE",
    }),
    tslib_1.__metadata("design:type", User_1.User)
], Webhook.prototype, "user", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    tslib_1.__metadata("design:type", String)
], Webhook.prototype, "source_guild_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.JoinColumn)({ name: "source_guild_id", foreignKeyConstraintName: "FK_webhook_source_guild_id" }),
    (0, typeorm_1.ManyToOne)(() => Guild_1.Guild, {
        onDelete: "CASCADE",
    }),
    tslib_1.__metadata("design:type", Guild_1.Guild)
], Webhook.prototype, "source_guild", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    tslib_1.__metadata("design:type", String)
], Webhook.prototype, "source_channel_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.JoinColumn)({
        name: "source_channel_id",
        foreignKeyConstraintName: "FK_webhook_source_channel_id",
    }),
    (0, typeorm_1.ManyToOne)(() => Channel_1.Channel, {
        onDelete: "CASCADE",
    }),
    tslib_1.__metadata("design:type", Channel_1.Channel)
], Webhook.prototype, "source_channel", void 0);
exports.Webhook = Webhook = tslib_1.__decorate([
    (0, typeorm_1.Entity)({
        name: "webhooks",
    })
], Webhook);
//# sourceMappingURL=Webhook.js.map