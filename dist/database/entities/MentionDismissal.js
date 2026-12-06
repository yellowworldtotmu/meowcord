"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.MentionDismissal = void 0;
const tslib_1 = require("tslib");
const typeorm_1 = require("typeorm");
const Message_1 = require("./Message");
const User_1 = require("./User");
let MentionDismissal = class MentionDismissal extends typeorm_1.BaseEntity {
    user_id;
    message_id;
    user;
    message;
};
exports.MentionDismissal = MentionDismissal;
tslib_1.__decorate([
    (0, typeorm_1.PrimaryColumn)({ type: "int8" }),
    tslib_1.__metadata("design:type", String)
], MentionDismissal.prototype, "user_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.PrimaryColumn)({ type: "int8" }),
    tslib_1.__metadata("design:type", String)
], MentionDismissal.prototype, "message_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.JoinColumn)({ name: "user_id", foreignKeyConstraintName: "FK_mention_dismissal_user_id" }),
    (0, typeorm_1.ManyToOne)(() => User_1.User, { onDelete: "CASCADE" }),
    tslib_1.__metadata("design:type", User_1.User)
], MentionDismissal.prototype, "user", void 0);
tslib_1.__decorate([
    (0, typeorm_1.JoinColumn)({ name: "message_id", foreignKeyConstraintName: "FK_mention_dismissal_message_id" }),
    (0, typeorm_1.ManyToOne)(() => Message_1.Message, { onDelete: "CASCADE" }),
    tslib_1.__metadata("design:type", Message_1.Message)
], MentionDismissal.prototype, "message", void 0);
exports.MentionDismissal = MentionDismissal = tslib_1.__decorate([
    (0, typeorm_1.Entity)({
        name: "mention_dismissals",
    })
], MentionDismissal);
//# sourceMappingURL=MentionDismissal.js.map