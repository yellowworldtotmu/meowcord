"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.StorageInventoryWork = void 0;
const tslib_1 = require("tslib");
const typeorm_1 = require("typeorm");
let StorageInventoryWork = class StorageInventoryWork extends typeorm_1.BaseEntity {
    namespace;
    kind;
    path;
    epoch;
    identity;
    cursor;
    prefix;
    state;
};
exports.StorageInventoryWork = StorageInventoryWork;
tslib_1.__decorate([
    (0, typeorm_1.PrimaryColumn)(),
    tslib_1.__metadata("design:type", String)
], StorageInventoryWork.prototype, "namespace", void 0);
tslib_1.__decorate([
    (0, typeorm_1.PrimaryColumn)(),
    tslib_1.__metadata("design:type", String)
], StorageInventoryWork.prototype, "kind", void 0);
tslib_1.__decorate([
    (0, typeorm_1.PrimaryColumn)(),
    tslib_1.__metadata("design:type", String)
], StorageInventoryWork.prototype, "path", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)(),
    tslib_1.__metadata("design:type", String)
], StorageInventoryWork.prototype, "epoch", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)(),
    tslib_1.__metadata("design:type", String)
], StorageInventoryWork.prototype, "identity", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "bigint", default: "0" }),
    tslib_1.__metadata("design:type", String)
], StorageInventoryWork.prototype, "cursor", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)(),
    tslib_1.__metadata("design:type", String)
], StorageInventoryWork.prototype, "prefix", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ default: "pending" }),
    tslib_1.__metadata("design:type", String)
], StorageInventoryWork.prototype, "state", void 0);
exports.StorageInventoryWork = StorageInventoryWork = tslib_1.__decorate([
    (0, typeorm_1.Entity)({ name: "storage_inventory_work" })
], StorageInventoryWork);
//# sourceMappingURL=StorageInventoryWork.js.map