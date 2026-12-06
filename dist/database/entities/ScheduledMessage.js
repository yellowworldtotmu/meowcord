"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ScheduledMessage = exports.ScheduledMessageState = void 0;
const tslib_1 = require("tslib");
const typeorm_1 = require("typeorm");
const BaseClass_1 = require("./BaseClass");
const User_1 = require("./User");
const Channel_1 = require("./Channel");
var ScheduledMessageState;
(function (ScheduledMessageState) {
    ScheduledMessageState[ScheduledMessageState["SCHEDULED"] = 0] = "SCHEDULED";
    ScheduledMessageState[ScheduledMessageState["ERROR_SCHEDULED_MESSAGES_DISABLED"] = 1] = "ERROR_SCHEDULED_MESSAGES_DISABLED";
    ScheduledMessageState[ScheduledMessageState["ERROR_USER_NOT_FOUND"] = 2] = "ERROR_USER_NOT_FOUND";
    ScheduledMessageState[ScheduledMessageState["ERROR_USER_CANNOT_USE_SCHEDULED_MESSAGES"] = 3] = "ERROR_USER_CANNOT_USE_SCHEDULED_MESSAGES";
    ScheduledMessageState[ScheduledMessageState["ERROR_CHANNEL_NOT_FOUND"] = 4] = "ERROR_CHANNEL_NOT_FOUND";
    ScheduledMessageState[ScheduledMessageState["ERROR_SEND_FAILED"] = 5] = "ERROR_SEND_FAILED";
})(ScheduledMessageState || (exports.ScheduledMessageState = ScheduledMessageState = {}));
let ScheduledMessage = class ScheduledMessage extends BaseClass_1.BaseClass {
    user_id;
    user;
    channel_id;
    channel;
    send_at;
    payload;
    state;
    claim_token;
    claim_until;
    message_id;
};
exports.ScheduledMessage = ScheduledMessage;
tslib_1.__decorate([
    (0, typeorm_1.Index)("IDX_scheduled_message_user_id"),
    (0, typeorm_1.Column)(),
    tslib_1.__metadata("design:type", String)
], ScheduledMessage.prototype, "user_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.JoinColumn)({ name: "user_id", foreignKeyConstraintName: "FK_scheduled_message_user_id" }),
    (0, typeorm_1.ManyToOne)(() => User_1.User, { onDelete: "CASCADE" }),
    tslib_1.__metadata("design:type", User_1.User)
], ScheduledMessage.prototype, "user", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)(),
    tslib_1.__metadata("design:type", String)
], ScheduledMessage.prototype, "channel_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.JoinColumn)({ name: "channel_id", foreignKeyConstraintName: "FK_scheduled_message_channel_id" }),
    (0, typeorm_1.ManyToOne)(() => Channel_1.Channel, { onDelete: "CASCADE" }),
    tslib_1.__metadata("design:type", Channel_1.Channel)
], ScheduledMessage.prototype, "channel", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "timestamp with time zone" }),
    tslib_1.__metadata("design:type", Date)
], ScheduledMessage.prototype, "send_at", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "jsonb" }),
    tslib_1.__metadata("design:type", Object)
], ScheduledMessage.prototype, "payload", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "int2", default: ScheduledMessageState.SCHEDULED }),
    tslib_1.__metadata("design:type", Number)
], ScheduledMessage.prototype, "state", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "uuid", nullable: true, select: false }),
    tslib_1.__metadata("design:type", Object)
], ScheduledMessage.prototype, "claim_token", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "timestamp with time zone", nullable: true, select: false }),
    tslib_1.__metadata("design:type", Object)
], ScheduledMessage.prototype, "claim_until", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "bigint", nullable: true, select: false }),
    tslib_1.__metadata("design:type", Object)
], ScheduledMessage.prototype, "message_id", void 0);
exports.ScheduledMessage = ScheduledMessage = tslib_1.__decorate([
    (0, typeorm_1.Entity)({
        name: "scheduled_messages",
    }),
    (0, typeorm_1.Index)("IDX_scheduled_message_due", ["state", "send_at"])
], ScheduledMessage);
//# sourceMappingURL=ScheduledMessage.js.map