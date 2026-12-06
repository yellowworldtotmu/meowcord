"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Tag = void 0;
const tslib_1 = require("tslib");
const typeorm_1 = require("typeorm");
const BaseClass_1 = require("./BaseClass");
const Channel_1 = require("./Channel");
let Tag = class Tag extends BaseClass_1.BaseClass {
    channel_id;
    channel;
    name;
    moderated = false;
    emoji_id;
    emoji_name;
    position = 0;
    toJSON() {
        return {
            name: this.name,
            id: this.id,
            moderated: this.moderated,
            emoji_id: this.emoji_id ?? null,
            emoji_name: this.emoji_name ?? null,
        };
    }
};
exports.Tag = Tag;
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "int8" }),
    (0, typeorm_1.Index)("IDX_tags_channel_id"),
    tslib_1.__metadata("design:type", String)
], Tag.prototype, "channel_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.JoinColumn)({ name: "channel_id", foreignKeyConstraintName: "FK_tag_channel_id" }),
    (0, typeorm_1.ManyToOne)(() => Channel_1.Channel, (channel) => channel.available_tags, {
        onDelete: "CASCADE",
    }),
    tslib_1.__metadata("design:type", Channel_1.Channel)
], Tag.prototype, "channel", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)(),
    tslib_1.__metadata("design:type", String)
], Tag.prototype, "name", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)(),
    tslib_1.__metadata("design:type", Boolean)
], Tag.prototype, "moderated", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true, type: "int8" }),
    tslib_1.__metadata("design:type", String)
], Tag.prototype, "emoji_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    tslib_1.__metadata("design:type", String)
], Tag.prototype, "emoji_name", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "int", default: 0 }),
    tslib_1.__metadata("design:type", Number)
], Tag.prototype, "position", void 0);
exports.Tag = Tag = tslib_1.__decorate([
    (0, typeorm_1.Entity)({
        name: "tags",
    })
], Tag);
//# sourceMappingURL=Tag.js.map