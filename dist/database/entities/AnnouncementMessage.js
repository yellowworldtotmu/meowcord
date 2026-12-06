"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AnnouncementMessage = void 0;
const tslib_1 = require("tslib");
const typeorm_1 = require("typeorm");
const BaseClass_1 = require("./BaseClass");
const Announcement_1 = require("./Announcement");
// one dm an announcement was delivered as, so deleting the announcement can take the messages back
let AnnouncementMessage = class AnnouncementMessage extends BaseClass_1.BaseClassWithoutId {
    message_id;
    channel_id;
    announcement_id;
    message;
    announcement;
};
exports.AnnouncementMessage = AnnouncementMessage;
tslib_1.__decorate([
    (0, typeorm_1.PrimaryColumn)({ type: "int8", foreignKeyConstraintName: "FK_announcement_messages_message_id" }),
    tslib_1.__metadata("design:type", String)
], AnnouncementMessage.prototype, "message_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "int8" }),
    tslib_1.__metadata("design:type", String)
], AnnouncementMessage.prototype, "channel_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "int8", foreignKeyConstraintName: "FK_announcement_messages_announcement_id" }),
    (0, typeorm_1.Index)("IDX_announcement_messages_announcement_id"),
    tslib_1.__metadata("design:type", String)
], AnnouncementMessage.prototype, "announcement_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.JoinColumn)({
        name: "message_id",
        foreignKeyConstraintName: "FK_announcement_messages_message_id",
    }),
    (0, typeorm_1.ManyToOne)(() => require("./Message").Message, { onDelete: "CASCADE" }),
    tslib_1.__metadata("design:type", Object)
], AnnouncementMessage.prototype, "message", void 0);
tslib_1.__decorate([
    (0, typeorm_1.JoinColumn)({
        name: "announcement_id",
        foreignKeyConstraintName: "FK_announcement_messages_announcement_id",
    }),
    (0, typeorm_1.ManyToOne)(() => Announcement_1.Announcement, { onDelete: "CASCADE" }),
    tslib_1.__metadata("design:type", Announcement_1.Announcement)
], AnnouncementMessage.prototype, "announcement", void 0);
exports.AnnouncementMessage = AnnouncementMessage = tslib_1.__decorate([
    (0, typeorm_1.Entity)({
        name: "announcement_messages",
    })
], AnnouncementMessage);
//# sourceMappingURL=AnnouncementMessage.js.map