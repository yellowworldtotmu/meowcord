"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CloudAttachment = void 0;
const tslib_1 = require("tslib");
const typeorm_1 = require("typeorm");
const BaseClass_1 = require("./BaseClass");
const User_1 = require("./User");
const Channel_1 = require("./Channel");
let CloudAttachment = class CloudAttachment extends BaseClass_1.BaseClass {
    // Internal tracking metadata
    userId;
    user;
    channelId; // channel the file is uploaded to
    channel; // channel the file is uploaded to
    uploadFilename;
    // User-provided info
    userAttachmentId;
    userFilename; // name of file attached
    userFileSize; // size of file in bytes
    userOriginalContentType;
    userIsClip; // whether the file is a clip
    // Actual file info, initialised after upload
    size; // size of file in bytes
    height; // height of file (if image)
    width; // width of file (if image)
    contentType;
    contentHash;
};
exports.CloudAttachment = CloudAttachment;
tslib_1.__decorate([
    (0, typeorm_1.Column)({ name: "user_id", nullable: true }),
    tslib_1.__metadata("design:type", String)
], CloudAttachment.prototype, "userId", void 0);
tslib_1.__decorate([
    (0, typeorm_1.JoinColumn)({ name: "user_id", foreignKeyConstraintName: "FK_cloud_attachment_user_id" }),
    (0, typeorm_1.ManyToOne)(() => User_1.User, { nullable: true, onDelete: "SET NULL" }),
    tslib_1.__metadata("design:type", User_1.User)
], CloudAttachment.prototype, "user", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ name: "channel_id", nullable: true }),
    tslib_1.__metadata("design:type", String)
], CloudAttachment.prototype, "channelId", void 0);
tslib_1.__decorate([
    (0, typeorm_1.JoinColumn)({ name: "channel_id", foreignKeyConstraintName: "FK_cloud_attachment_channel_id" }),
    (0, typeorm_1.ManyToOne)(() => Channel_1.Channel, { nullable: true, onDelete: "SET NULL" }),
    tslib_1.__metadata("design:type", Channel_1.Channel)
], CloudAttachment.prototype, "channel", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ name: "upload_filename" }),
    tslib_1.__metadata("design:type", String)
], CloudAttachment.prototype, "uploadFilename", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ name: "user_attachment_id", nullable: true }),
    tslib_1.__metadata("design:type", String)
], CloudAttachment.prototype, "userAttachmentId", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ name: "user_filename" }),
    tslib_1.__metadata("design:type", String)
], CloudAttachment.prototype, "userFilename", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ name: "user_file_size", nullable: true }),
    tslib_1.__metadata("design:type", Number)
], CloudAttachment.prototype, "userFileSize", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ name: "user_original_content_type", nullable: true }),
    tslib_1.__metadata("design:type", String)
], CloudAttachment.prototype, "userOriginalContentType", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ name: "user_is_clip", nullable: true }),
    tslib_1.__metadata("design:type", Boolean)
], CloudAttachment.prototype, "userIsClip", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    tslib_1.__metadata("design:type", Number)
], CloudAttachment.prototype, "size", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    tslib_1.__metadata("design:type", Number)
], CloudAttachment.prototype, "height", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    tslib_1.__metadata("design:type", Number)
], CloudAttachment.prototype, "width", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ name: "content_type", nullable: true }),
    tslib_1.__metadata("design:type", String)
], CloudAttachment.prototype, "contentType", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ name: "content_hash", type: "varchar", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], CloudAttachment.prototype, "contentHash", void 0);
exports.CloudAttachment = CloudAttachment = tslib_1.__decorate([
    (0, typeorm_1.Entity)({
        name: "cloud_attachments",
    })
], CloudAttachment);
//# sourceMappingURL=CloudAttachment.js.map