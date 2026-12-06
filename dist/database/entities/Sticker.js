"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Sticker = void 0;
const tslib_1 = require("tslib");
const typeorm_1 = require("typeorm");
const BaseClass_1 = require("./BaseClass");
const Guild_1 = require("./Guild");
const User_1 = require("./User");
const schemas_1 = require("@spacebar/schemas");
let Sticker = class Sticker extends BaseClass_1.BaseClass {
    name;
    version;
    description;
    available;
    tags;
    pack_id;
    pack;
    guild_id;
    guild;
    user_id;
    user;
    type;
    format_type;
    sort_value;
    pack_upload = false;
    toJSON() {
        const json = super.toJSON();
        delete json.pack_upload;
        return { ...json, user: this.user?.toPublicUser?.() ?? undefined };
    }
};
exports.Sticker = Sticker;
tslib_1.__decorate([
    (0, typeorm_1.Column)(),
    tslib_1.__metadata("design:type", String)
], Sticker.prototype, "name", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "bigint", default: 0 }),
    tslib_1.__metadata("design:type", String)
], Sticker.prototype, "version", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    tslib_1.__metadata("design:type", String)
], Sticker.prototype, "description", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    tslib_1.__metadata("design:type", Boolean)
], Sticker.prototype, "available", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    tslib_1.__metadata("design:type", String)
], Sticker.prototype, "tags", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    tslib_1.__metadata("design:type", String)
], Sticker.prototype, "pack_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.JoinColumn)({ name: "pack_id", foreignKeyConstraintName: "FK_sticker_pack_id" }),
    (0, typeorm_1.ManyToOne)(() => require("./StickerPack").StickerPack, {
        onDelete: "CASCADE",
        nullable: true,
    }),
    tslib_1.__metadata("design:type", Object)
], Sticker.prototype, "pack", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    (0, typeorm_1.Index)("IDX_stickers_guild_id"),
    tslib_1.__metadata("design:type", String)
], Sticker.prototype, "guild_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.JoinColumn)({ name: "guild_id", foreignKeyConstraintName: "FK_sticker_guild_id" }),
    (0, typeorm_1.ManyToOne)(() => Guild_1.Guild, (guild) => guild.stickers, {
        onDelete: "CASCADE",
    }),
    tslib_1.__metadata("design:type", Guild_1.Guild)
], Sticker.prototype, "guild", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    tslib_1.__metadata("design:type", String)
], Sticker.prototype, "user_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.JoinColumn)({ name: "user_id", foreignKeyConstraintName: "FK_sticker_user_id" }),
    (0, typeorm_1.ManyToOne)(() => User_1.User, {
        onDelete: "CASCADE",
    }),
    tslib_1.__metadata("design:type", User_1.User)
], Sticker.prototype, "user", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "int" }),
    tslib_1.__metadata("design:type", Number)
], Sticker.prototype, "type", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "int" }),
    tslib_1.__metadata("design:type", Number)
], Sticker.prototype, "format_type", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "int", nullable: true }),
    tslib_1.__metadata("design:type", Number)
], Sticker.prototype, "sort_value", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ default: false }),
    tslib_1.__metadata("design:type", Boolean)
], Sticker.prototype, "pack_upload", void 0);
exports.Sticker = Sticker = tslib_1.__decorate([
    (0, typeorm_1.Entity)({
        name: "stickers",
    })
], Sticker);
//# sourceMappingURL=Sticker.js.map