"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ReadState = void 0;
const tslib_1 = require("tslib");
const typeorm_1 = require("typeorm");
const BaseClass_1 = require("./BaseClass");
const Channel_1 = require("./Channel");
const User_1 = require("./User");
const schemas_1 = require("@spacebar/schemas");
// for read receipts
// notification cursor and public read receipt need to be forwards-only (the former to prevent re-pinging when marked as unread, and the latter to be acceptable as a legal acknowledgement in criminal proceedings), and private read marker needs to be advance-rewind capable
// public read receipt ≥ notification cursor ≥ private fully read marker
let ReadState = class ReadState extends BaseClass_1.BaseClass {
    channel_id;
    channel;
    user_id;
    user;
    last_message_id;
    last_acked_id;
    notifications_cursor;
    mention_count;
    badge_count;
    last_pin_timestamp;
    read_state_type;
    flags;
};
exports.ReadState = ReadState;
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "int8" }),
    tslib_1.__metadata("design:type", String)
], ReadState.prototype, "channel_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.JoinColumn)({ name: "channel_id", foreignKeyConstraintName: "FK_read_state_channel_id" }),
    (0, typeorm_1.ManyToOne)(() => Channel_1.Channel, {
        onDelete: "CASCADE",
    }),
    tslib_1.__metadata("design:type", Channel_1.Channel)
], ReadState.prototype, "channel", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "int8" }),
    (0, typeorm_1.Index)("IDX_read_states_user_id"),
    tslib_1.__metadata("design:type", String)
], ReadState.prototype, "user_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.JoinColumn)({ name: "user_id", foreignKeyConstraintName: "FK_read_state_user_id" }),
    (0, typeorm_1.ManyToOne)(() => User_1.User, {
        onDelete: "CASCADE",
    }),
    tslib_1.__metadata("design:type", User_1.User)
], ReadState.prototype, "user", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "int8", nullable: true }),
    tslib_1.__metadata("design:type", String)
], ReadState.prototype, "last_message_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "int8", nullable: true }),
    tslib_1.__metadata("design:type", String)
], ReadState.prototype, "last_acked_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    tslib_1.__metadata("design:type", String)
], ReadState.prototype, "notifications_cursor", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ default: 0 }),
    tslib_1.__metadata("design:type", Number)
], ReadState.prototype, "mention_count", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ default: 0 }),
    tslib_1.__metadata("design:type", Number)
], ReadState.prototype, "badge_count", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    tslib_1.__metadata("design:type", Date)
], ReadState.prototype, "last_pin_timestamp", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ default: schemas_1.ReadStateType.CHANNEL }),
    tslib_1.__metadata("design:type", Number)
], ReadState.prototype, "read_state_type", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ default: 0 }),
    tslib_1.__metadata("design:type", Number)
], ReadState.prototype, "flags", void 0);
exports.ReadState = ReadState = tslib_1.__decorate([
    (0, typeorm_1.Entity)({
        name: "read_states",
    }),
    (0, typeorm_1.Index)(["channel_id", "user_id"], { unique: true })
], ReadState);
//# sourceMappingURL=ReadState.js.map