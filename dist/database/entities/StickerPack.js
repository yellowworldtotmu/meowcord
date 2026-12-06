"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.StickerPack = void 0;
const tslib_1 = require("tslib");
const typeorm_1 = require("typeorm");
const BaseClass_1 = require("./BaseClass");
const Sticker_1 = require("./Sticker");
let StickerPack = class StickerPack extends BaseClass_1.BaseClass {
    name;
    description;
    banner_asset_id;
    stickers;
    sku_id;
    cover_sticker_id;
    cover_sticker;
    position = 0;
    hidden = false;
};
exports.StickerPack = StickerPack;
tslib_1.__decorate([
    (0, typeorm_1.Column)(),
    tslib_1.__metadata("design:type", String)
], StickerPack.prototype, "name", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    tslib_1.__metadata("design:type", String)
], StickerPack.prototype, "description", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    tslib_1.__metadata("design:type", String)
], StickerPack.prototype, "banner_asset_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.OneToMany)(() => Sticker_1.Sticker, (sticker) => sticker.pack, {
        cascade: true,
        orphanedRowAction: "delete",
    }),
    tslib_1.__metadata("design:type", Array)
], StickerPack.prototype, "stickers", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "int8", nullable: true }),
    tslib_1.__metadata("design:type", String)
], StickerPack.prototype, "sku_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    tslib_1.__metadata("design:type", String)
], StickerPack.prototype, "cover_sticker_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.ManyToOne)(() => Sticker_1.Sticker, { nullable: true }),
    (0, typeorm_1.JoinColumn)({ foreignKeyConstraintName: "FK_sticker_pack_cover_sticker_id" }),
    tslib_1.__metadata("design:type", Sticker_1.Sticker)
], StickerPack.prototype, "cover_sticker", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "int", default: 0 }),
    tslib_1.__metadata("design:type", Number)
], StickerPack.prototype, "position", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ default: false }),
    tslib_1.__metadata("design:type", Boolean)
], StickerPack.prototype, "hidden", void 0);
exports.StickerPack = StickerPack = tslib_1.__decorate([
    (0, typeorm_1.Entity)({
        name: "sticker_packs",
    })
], StickerPack);
//# sourceMappingURL=StickerPack.js.map