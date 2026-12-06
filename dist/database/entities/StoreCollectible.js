"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.StoreHiddenPack = exports.StoreItem = exports.StorePack = void 0;
const tslib_1 = require("tslib");
const typeorm_1 = require("typeorm");
const BaseClass_1 = require("./BaseClass");
// the admin panel's own shop: packs (shop categories) of avatar decorations, profile effects, nameplates and profile
// frames, listed next to the catalog mirrored from discord. Ids double as SKU ids, and art lives on the CDN under
// media/v1/collectibles-shop/<sku id>/..., where the client looks for collectible art
let StorePack = class StorePack extends BaseClass_1.BaseClass {
    name;
    summary = "";
    // hashes of the uploaded art, also used to bust caches when it changes
    banner_hash;
    logo_hash;
    position = 0;
    created_at = new Date();
};
exports.StorePack = StorePack;
tslib_1.__decorate([
    (0, typeorm_1.Column)(),
    tslib_1.__metadata("design:type", String)
], StorePack.prototype, "name", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "text", default: "" }),
    tslib_1.__metadata("design:type", String)
], StorePack.prototype, "summary", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "character varying", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], StorePack.prototype, "banner_hash", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "character varying", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], StorePack.prototype, "logo_hash", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "int", default: 0 }),
    tslib_1.__metadata("design:type", Number)
], StorePack.prototype, "position", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "timestamptz", default: () => "now()" }),
    tslib_1.__metadata("design:type", Date)
], StorePack.prototype, "created_at", void 0);
exports.StorePack = StorePack = tslib_1.__decorate([
    (0, typeorm_1.Entity)({
        name: "store_packs",
    })
], StorePack);
let StoreItem = class StoreItem extends BaseClass_1.BaseClass {
    pack_id;
    pack;
    type; // CollectibleItemType: 0 avatar decoration, 1 profile effect, 2 nameplate, 3 profile frame
    name;
    summary = "";
    // read out by screen readers
    label = "";
    data = {};
    position = 0;
    created_at = new Date();
};
exports.StoreItem = StoreItem;
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "int8", foreignKeyConstraintName: "FK_store_items_pack_id" }),
    (0, typeorm_1.Index)("IDX_store_items_pack_id"),
    tslib_1.__metadata("design:type", String)
], StoreItem.prototype, "pack_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.JoinColumn)({ name: "pack_id", foreignKeyConstraintName: "FK_store_items_pack_id" }),
    (0, typeorm_1.ManyToOne)(() => StorePack, { onDelete: "CASCADE" }),
    tslib_1.__metadata("design:type", StorePack)
], StoreItem.prototype, "pack", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "int" }),
    tslib_1.__metadata("design:type", Number)
], StoreItem.prototype, "type", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)(),
    tslib_1.__metadata("design:type", String)
], StoreItem.prototype, "name", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "text", default: "" }),
    tslib_1.__metadata("design:type", String)
], StoreItem.prototype, "summary", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "text", default: "" }),
    tslib_1.__metadata("design:type", String)
], StoreItem.prototype, "label", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "jsonb", default: {} }),
    tslib_1.__metadata("design:type", Object)
], StoreItem.prototype, "data", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "int", default: 0 }),
    tslib_1.__metadata("design:type", Number)
], StoreItem.prototype, "position", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "timestamptz", default: () => "now()" }),
    tslib_1.__metadata("design:type", Date)
], StoreItem.prototype, "created_at", void 0);
exports.StoreItem = StoreItem = tslib_1.__decorate([
    (0, typeorm_1.Entity)({
        name: "store_items",
    })
], StoreItem);
// a pack of the mirrored discord catalog the admins took out of the shop; people who already have its items keep them
let StoreHiddenPack = class StoreHiddenPack extends BaseClass_1.BaseClassWithoutId {
    sku_id;
    hidden = true;
    customization = {};
};
exports.StoreHiddenPack = StoreHiddenPack;
tslib_1.__decorate([
    (0, typeorm_1.PrimaryColumn)({ type: "int8" }),
    tslib_1.__metadata("design:type", String)
], StoreHiddenPack.prototype, "sku_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "boolean", default: true }),
    tslib_1.__metadata("design:type", Boolean)
], StoreHiddenPack.prototype, "hidden", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "jsonb", default: {} }),
    tslib_1.__metadata("design:type", Object)
], StoreHiddenPack.prototype, "customization", void 0);
exports.StoreHiddenPack = StoreHiddenPack = tslib_1.__decorate([
    (0, typeorm_1.Entity)({
        name: "store_hidden_packs",
    })
], StoreHiddenPack);
//# sourceMappingURL=StoreCollectible.js.map