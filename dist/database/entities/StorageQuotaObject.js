"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.StorageQuotaObject = void 0;
const tslib_1 = require("tslib");
const typeorm_1 = require("typeorm");
let StorageQuotaObject = class StorageQuotaObject extends typeorm_1.BaseEntity {
    namespace;
    path;
    principal;
    category;
    bytes;
    generation;
    pending_operation;
    state;
};
exports.StorageQuotaObject = StorageQuotaObject;
tslib_1.__decorate([
    (0, typeorm_1.PrimaryColumn)(),
    tslib_1.__metadata("design:type", String)
], StorageQuotaObject.prototype, "namespace", void 0);
tslib_1.__decorate([
    (0, typeorm_1.PrimaryColumn)(),
    tslib_1.__metadata("design:type", String)
], StorageQuotaObject.prototype, "path", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)(),
    tslib_1.__metadata("design:type", String)
], StorageQuotaObject.prototype, "principal", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)(),
    tslib_1.__metadata("design:type", String)
], StorageQuotaObject.prototype, "category", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "bigint", default: "0" }),
    tslib_1.__metadata("design:type", String)
], StorageQuotaObject.prototype, "bytes", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)(),
    tslib_1.__metadata("design:type", String)
], StorageQuotaObject.prototype, "generation", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    tslib_1.__metadata("design:type", String)
], StorageQuotaObject.prototype, "pending_operation", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ default: "reserved" }),
    tslib_1.__metadata("design:type", String)
], StorageQuotaObject.prototype, "state", void 0);
exports.StorageQuotaObject = StorageQuotaObject = tslib_1.__decorate([
    (0, typeorm_1.Entity)({ name: "storage_quota_objects" })
], StorageQuotaObject);
//# sourceMappingURL=StorageQuotaObject.js.map