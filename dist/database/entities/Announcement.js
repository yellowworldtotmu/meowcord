"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Announcement = void 0;
const tslib_1 = require("tslib");
const typeorm_1 = require("typeorm");
const BaseClass_1 = require("./BaseClass");
// a staff announcement the official system account sent out from the admin panel
let Announcement = class Announcement extends BaseClass_1.BaseClass {
    // only announcements sent before they became plain messages have one
    title;
    body;
    audience; // "everyone" | "staff"
    sent_by;
    recipient_count = 0;
    attachment_count = 0;
    durable = false;
    created_at = new Date();
};
exports.Announcement = Announcement;
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "character varying", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], Announcement.prototype, "title", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "text" }),
    tslib_1.__metadata("design:type", String)
], Announcement.prototype, "body", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)(),
    tslib_1.__metadata("design:type", String)
], Announcement.prototype, "audience", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "int8", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], Announcement.prototype, "sent_by", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "int", default: 0 }),
    tslib_1.__metadata("design:type", Number)
], Announcement.prototype, "recipient_count", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "int", default: 0 }),
    tslib_1.__metadata("design:type", Number)
], Announcement.prototype, "attachment_count", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "boolean", default: false }),
    tslib_1.__metadata("design:type", Boolean)
], Announcement.prototype, "durable", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "timestamptz", default: () => "now()" }),
    tslib_1.__metadata("design:type", Date)
], Announcement.prototype, "created_at", void 0);
exports.Announcement = Announcement = tslib_1.__decorate([
    (0, typeorm_1.Entity)({
        name: "announcements",
    })
], Announcement);
//# sourceMappingURL=Announcement.js.map