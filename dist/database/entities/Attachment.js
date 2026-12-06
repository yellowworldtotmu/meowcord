"use strict";
var Attachment_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.Attachment = void 0;
const tslib_1 = require("tslib");
const typeorm_1 = require("typeorm");
const util_1 = require("@spacebar/util/util");
const Signing_1 = require("@spacebar/util/Signing");
const Attachments_1 = require("@spacebar/schemas/api/messages/Attachments");
const BaseClass_1 = require("./BaseClass");
let Attachment = Attachment_1 = class Attachment extends BaseClass_1.BaseClass {
    filename; // name of file attached
    size; // size of file in bytes
    height; // height of file (if image)
    width; // width of file (if image)
    content_type;
    message_id;
    channel_id;
    message;
    channel;
    description;
    flags;
    content_scan_version;
    placeholder_version;
    placeholder;
    duration_secs;
    waveform;
    title;
    clip_created_at;
    toJSON() {
        const channelId = this.channel_id ?? this.channel?.id ?? this.message?.channel_id;
        const messageId = this.message_id ?? this.message?.id;
        const cdn = util_1.Config.get().cdn.endpointPublic?.replace(/\/+$/, "");
        return {
            ...this,
            url: `${cdn}/attachments/${channelId}/${this.id}/${this.filename}`,
            proxy_url: `${cdn}/attachments/${channelId}/${this.id}/${this.filename}`,
        };
    }
    signUrls(data) {
        const att = Attachment_1.prototype.toJSON.apply(this);
        return {
            ...att,
            url: (0, Signing_1.getUrlSignature)(new Signing_1.NewUrlSignatureData({ ...data, url: att.url }))
                .applyToUrl(att.url)
                .toString(),
            proxy_url: att.proxy_url
                ? (0, Signing_1.getUrlSignature)(new Signing_1.NewUrlSignatureData({ ...data, url: att.proxy_url }))
                    .applyToUrl(att.proxy_url)
                    .toString()
                : att.proxy_url,
        };
    }
};
exports.Attachment = Attachment;
tslib_1.__decorate([
    (0, typeorm_1.Column)(),
    tslib_1.__metadata("design:type", String)
], Attachment.prototype, "filename", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)(),
    tslib_1.__metadata("design:type", Number)
], Attachment.prototype, "size", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    tslib_1.__metadata("design:type", Number)
], Attachment.prototype, "height", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    tslib_1.__metadata("design:type", Number)
], Attachment.prototype, "width", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    tslib_1.__metadata("design:type", String)
], Attachment.prototype, "content_type", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true, foreignKeyConstraintName: "FK_attachment_message_id" }),
    (0, typeorm_1.Index)("IDX_attachments_message_id"),
    tslib_1.__metadata("design:type", String)
], Attachment.prototype, "message_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true, foreignKeyConstraintName: "FK_attachment_channel_id" }),
    tslib_1.__metadata("design:type", String)
], Attachment.prototype, "channel_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.JoinColumn)({ name: "message_id", foreignKeyConstraintName: "FK_attachment_message_id" }),
    (0, typeorm_1.ManyToOne)(() => require("./Message").Message, (message) => message.attachments, {
        onDelete: "CASCADE",
    }),
    tslib_1.__metadata("design:type", Object)
], Attachment.prototype, "message", void 0);
tslib_1.__decorate([
    (0, typeorm_1.JoinColumn)({ name: "channel_id", foreignKeyConstraintName: "FK_attachment_channel_id" }),
    (0, typeorm_1.ManyToOne)(() => require("./Channel").Channel, {
        onDelete: "CASCADE",
    }),
    tslib_1.__metadata("design:type", Object)
], Attachment.prototype, "channel", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true, type: "character varying" }),
    tslib_1.__metadata("design:type", String)
], Attachment.prototype, "description", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true, type: "int2" }),
    tslib_1.__metadata("design:type", Number)
], Attachment.prototype, "flags", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true, type: "int2" }),
    tslib_1.__metadata("design:type", Number)
], Attachment.prototype, "content_scan_version", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true, type: "int2" }),
    tslib_1.__metadata("design:type", Number)
], Attachment.prototype, "placeholder_version", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true, type: "character varying" }),
    tslib_1.__metadata("design:type", String)
], Attachment.prototype, "placeholder", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true, type: "float8" }),
    tslib_1.__metadata("design:type", Number)
], Attachment.prototype, "duration_secs", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true, type: "character varying" }),
    tslib_1.__metadata("design:type", String)
], Attachment.prototype, "waveform", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true, type: "character varying" }),
    tslib_1.__metadata("design:type", String)
], Attachment.prototype, "title", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true, type: "timestamp with time zone" }),
    tslib_1.__metadata("design:type", Date)
], Attachment.prototype, "clip_created_at", void 0);
exports.Attachment = Attachment = Attachment_1 = tslib_1.__decorate([
    (0, typeorm_1.Entity)({
        name: "attachments",
    })
], Attachment);
//# sourceMappingURL=Attachment.js.map