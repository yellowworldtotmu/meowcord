"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.FormerRecipient = exports.Recipient = void 0;
const tslib_1 = require("tslib");
const typeorm_1 = require("typeorm");
const BaseClass_1 = require("./BaseClass");
let Recipient = class Recipient extends BaseClass_1.BaseClass {
    channel_id;
    channel;
    user_id;
    user;
    closed;
    message_request_timestamp;
    blocked_user_warning_dismissed;
};
exports.Recipient = Recipient;
tslib_1.__decorate([
    (0, typeorm_1.Column)(),
    (0, typeorm_1.Index)("IDX_recipients_channel_id"),
    tslib_1.__metadata("design:type", String)
], Recipient.prototype, "channel_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.JoinColumn)({ name: "channel_id", foreignKeyConstraintName: "FK_recipient_channel_id" }),
    (0, typeorm_1.ManyToOne)(() => require("./Channel").Channel, {
        onDelete: "CASCADE",
    }),
    tslib_1.__metadata("design:type", Object)
], Recipient.prototype, "channel", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)(),
    (0, typeorm_1.Index)("IDX_recipients_user_id"),
    tslib_1.__metadata("design:type", String)
], Recipient.prototype, "user_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.JoinColumn)({ name: "user_id", foreignKeyConstraintName: "FK_recipient_user_id" }),
    (0, typeorm_1.ManyToOne)(() => require("./User").User, {
        onDelete: "CASCADE",
    }),
    tslib_1.__metadata("design:type", Object)
], Recipient.prototype, "user", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ default: false }),
    tslib_1.__metadata("design:type", Boolean)
], Recipient.prototype, "closed", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true, type: Date }),
    tslib_1.__metadata("design:type", Object)
], Recipient.prototype, "message_request_timestamp", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ default: false }),
    tslib_1.__metadata("design:type", Boolean)
], Recipient.prototype, "blocked_user_warning_dismissed", void 0);
exports.Recipient = Recipient = tslib_1.__decorate([
    (0, typeorm_1.Entity)({
        name: "recipients",
    })
], Recipient);
let FormerRecipient = class FormerRecipient extends typeorm_1.BaseEntity {
    channel_id;
    user_id;
    host_instance;
    left_at;
};
exports.FormerRecipient = FormerRecipient;
tslib_1.__decorate([
    (0, typeorm_1.PrimaryColumn)({ type: "int8" }),
    tslib_1.__metadata("design:type", String)
], FormerRecipient.prototype, "channel_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.PrimaryColumn)({ type: "int8" }),
    (0, typeorm_1.Index)("IDX_former_recipients_user_id"),
    tslib_1.__metadata("design:type", String)
], FormerRecipient.prototype, "user_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "varchar", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], FormerRecipient.prototype, "host_instance", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "timestamptz" }),
    tslib_1.__metadata("design:type", Date)
], FormerRecipient.prototype, "left_at", void 0);
exports.FormerRecipient = FormerRecipient = tslib_1.__decorate([
    (0, typeorm_1.Entity)({ name: "former_recipients" })
], FormerRecipient);
//# sourceMappingURL=Recipient.js.map