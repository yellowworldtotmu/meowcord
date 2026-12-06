"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SavedMessage = void 0;
const tslib_1 = require("tslib");
const typeorm_1 = require("typeorm");
const BaseClass_1 = require("./BaseClass");
const User_1 = require("./User");
const Channel_1 = require("./Channel");
const Message_1 = require("./Message");
let SavedMessage = class SavedMessage extends BaseClass_1.BaseClass {
    user_id;
    user;
    channel_id;
    channel;
    message_id;
    message;
    saved_at;
    due_at;
    notes;
};
exports.SavedMessage = SavedMessage;
tslib_1.__decorate([
    (0, typeorm_1.Column)(),
    tslib_1.__metadata("design:type", String)
], SavedMessage.prototype, "user_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.JoinColumn)({ name: "user_id", foreignKeyConstraintName: "FK_saved_message_user_id" }),
    (0, typeorm_1.ManyToOne)(() => User_1.User, { onDelete: "CASCADE" }),
    tslib_1.__metadata("design:type", User_1.User)
], SavedMessage.prototype, "user", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)(),
    tslib_1.__metadata("design:type", String)
], SavedMessage.prototype, "channel_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.JoinColumn)({ name: "channel_id", foreignKeyConstraintName: "FK_saved_message_channel_id" }),
    (0, typeorm_1.ManyToOne)(() => Channel_1.Channel, { onDelete: "CASCADE" }),
    tslib_1.__metadata("design:type", Channel_1.Channel)
], SavedMessage.prototype, "channel", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)(),
    tslib_1.__metadata("design:type", String)
], SavedMessage.prototype, "message_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.JoinColumn)({ name: "message_id", foreignKeyConstraintName: "FK_saved_message_message_id" }),
    (0, typeorm_1.ManyToOne)(() => Message_1.Message, { onDelete: "CASCADE" }),
    tslib_1.__metadata("design:type", Message_1.Message)
], SavedMessage.prototype, "message", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "timestamp with time zone", default: () => "now()" }),
    tslib_1.__metadata("design:type", Date)
], SavedMessage.prototype, "saved_at", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "timestamp with time zone", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], SavedMessage.prototype, "due_at", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "varchar", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], SavedMessage.prototype, "notes", void 0);
exports.SavedMessage = SavedMessage = tslib_1.__decorate([
    (0, typeorm_1.Entity)({
        name: "saved_messages",
    }),
    (0, typeorm_1.Unique)("UQ_saved_message_user_message", ["user_id", "message_id"])
], SavedMessage);
//# sourceMappingURL=SavedMessage.js.map