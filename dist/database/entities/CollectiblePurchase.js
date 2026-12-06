"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CollectiblePurchase = void 0;
const tslib_1 = require("tslib");
const typeorm_1 = require("typeorm");
const BaseClass_1 = require("./BaseClass");
const User_1 = require("./User");
let CollectiblePurchase = class CollectiblePurchase extends BaseClass_1.BaseClassWithoutId {
    user_id;
    sku_id;
    user;
    purchased_at;
};
exports.CollectiblePurchase = CollectiblePurchase;
tslib_1.__decorate([
    (0, typeorm_1.PrimaryColumn)({ type: "int8" }),
    tslib_1.__metadata("design:type", String)
], CollectiblePurchase.prototype, "user_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.PrimaryColumn)({ type: "int8" }),
    tslib_1.__metadata("design:type", String)
], CollectiblePurchase.prototype, "sku_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.JoinColumn)({ name: "user_id", foreignKeyConstraintName: "FK_collectible_purchase_user_id" }),
    (0, typeorm_1.ManyToOne)(() => User_1.User, { onDelete: "CASCADE" }),
    tslib_1.__metadata("design:type", User_1.User)
], CollectiblePurchase.prototype, "user", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "timestamp with time zone" }),
    tslib_1.__metadata("design:type", Date)
], CollectiblePurchase.prototype, "purchased_at", void 0);
exports.CollectiblePurchase = CollectiblePurchase = tslib_1.__decorate([
    (0, typeorm_1.Entity)({
        name: "collectible_purchases",
    })
], CollectiblePurchase);
//# sourceMappingURL=CollectiblePurchase.js.map