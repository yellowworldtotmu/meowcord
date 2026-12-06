"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.StorageQuotaOperation = void 0;
const tslib_1 = require("tslib");
const typeorm_1 = require("typeorm");
let StorageQuotaOperation = class StorageQuotaOperation extends typeorm_1.BaseEntity {
    namespace;
    id;
    path;
    principal;
    category;
    upper_bytes;
    prior_bytes;
    prior_exists;
    prior_generation;
    state;
    actual_bytes;
    created_at;
};
exports.StorageQuotaOperation = StorageQuotaOperation;
tslib_1.__decorate([
    (0, typeorm_1.PrimaryColumn)(),
    tslib_1.__metadata("design:type", String)
], StorageQuotaOperation.prototype, "namespace", void 0);
tslib_1.__decorate([
    (0, typeorm_1.PrimaryColumn)(),
    tslib_1.__metadata("design:type", String)
], StorageQuotaOperation.prototype, "id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)(),
    tslib_1.__metadata("design:type", String)
], StorageQuotaOperation.prototype, "path", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)(),
    tslib_1.__metadata("design:type", String)
], StorageQuotaOperation.prototype, "principal", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)(),
    tslib_1.__metadata("design:type", String)
], StorageQuotaOperation.prototype, "category", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "bigint" }),
    tslib_1.__metadata("design:type", String)
], StorageQuotaOperation.prototype, "upper_bytes", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "bigint" }),
    tslib_1.__metadata("design:type", String)
], StorageQuotaOperation.prototype, "prior_bytes", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "boolean" }),
    tslib_1.__metadata("design:type", Boolean)
], StorageQuotaOperation.prototype, "prior_exists", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)(),
    tslib_1.__metadata("design:type", String)
], StorageQuotaOperation.prototype, "prior_generation", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ default: "reserved" }),
    tslib_1.__metadata("design:type", String)
], StorageQuotaOperation.prototype, "state", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "bigint", nullable: true }),
    tslib_1.__metadata("design:type", String)
], StorageQuotaOperation.prototype, "actual_bytes", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "timestamp with time zone", default: () => "CURRENT_TIMESTAMP" }),
    tslib_1.__metadata("design:type", Date)
], StorageQuotaOperation.prototype, "created_at", void 0);
exports.StorageQuotaOperation = StorageQuotaOperation = tslib_1.__decorate([
    (0, typeorm_1.Entity)({ name: "storage_quota_operations" })
], StorageQuotaOperation);
//# sourceMappingURL=StorageQuotaOperation.js.map