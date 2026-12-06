"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AnnouncementDelivery = void 0;
const tslib_1 = require("tslib");
const typeorm_1 = require("typeorm");
const BaseClass_1 = require("./BaseClass");
const Announcement_1 = require("./Announcement");
const User_1 = require("./User");
let AnnouncementDelivery = class AnnouncementDelivery extends BaseClass_1.BaseClassWithoutId {
    announcement_id;
    user_id;
    announcement;
    user;
    status;
    attempts;
    next_retry_at;
    last_error;
    lease_token;
    message_id;
};
exports.AnnouncementDelivery = AnnouncementDelivery;
tslib_1.__decorate([
    (0, typeorm_1.PrimaryColumn)({ type: "int8" }),
    tslib_1.__metadata("design:type", String)
], AnnouncementDelivery.prototype, "announcement_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.PrimaryColumn)({ type: "int8" }),
    tslib_1.__metadata("design:type", String)
], AnnouncementDelivery.prototype, "user_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.JoinColumn)({
        name: "announcement_id",
        foreignKeyConstraintName: "FK_announcement_deliveries_announcement",
    }),
    (0, typeorm_1.ManyToOne)(() => Announcement_1.Announcement, { onDelete: "CASCADE" }),
    tslib_1.__metadata("design:type", Announcement_1.Announcement)
], AnnouncementDelivery.prototype, "announcement", void 0);
tslib_1.__decorate([
    (0, typeorm_1.JoinColumn)({ name: "user_id", foreignKeyConstraintName: "FK_announcement_deliveries_user" }),
    (0, typeorm_1.ManyToOne)(() => User_1.User, { onDelete: "CASCADE" }),
    tslib_1.__metadata("design:type", User_1.User)
], AnnouncementDelivery.prototype, "user", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "varchar", default: "queued" }),
    tslib_1.__metadata("design:type", String)
], AnnouncementDelivery.prototype, "status", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "int", default: 0 }),
    tslib_1.__metadata("design:type", Number)
], AnnouncementDelivery.prototype, "attempts", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "timestamptz", default: () => "now()" }),
    tslib_1.__metadata("design:type", Date)
], AnnouncementDelivery.prototype, "next_retry_at", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "varchar", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], AnnouncementDelivery.prototype, "last_error", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "varchar", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], AnnouncementDelivery.prototype, "lease_token", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "int8", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], AnnouncementDelivery.prototype, "message_id", void 0);
exports.AnnouncementDelivery = AnnouncementDelivery = tslib_1.__decorate([
    (0, typeorm_1.Entity)({ name: "announcement_deliveries" }),
    (0, typeorm_1.Index)("IDX_announcement_deliveries_ready", ["status", "next_retry_at"])
], AnnouncementDelivery);
//# sourceMappingURL=AnnouncementDelivery.js.map