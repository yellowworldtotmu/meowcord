"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.StorageQuotaAccount = void 0;
const tslib_1 = require("tslib");
const typeorm_1 = require("typeorm");
let StorageQuotaAccount = class StorageQuotaAccount extends typeorm_1.BaseEntity {
    namespace;
    key;
    used_bytes;
    reserved_bytes;
    used_objects;
    reserved_objects;
    state;
};
exports.StorageQuotaAccount = StorageQuotaAccount;
tslib_1.__decorate([
    (0, typeorm_1.PrimaryColumn)(),
    tslib_1.__metadata("design:type", String)
], StorageQuotaAccount.prototype, "namespace", void 0);
tslib_1.__decorate([
    (0, typeorm_1.PrimaryColumn)(),
    tslib_1.__metadata("design:type", String)
], StorageQuotaAccount.prototype, "key", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "bigint", default: "0" }),
    tslib_1.__metadata("design:type", String)
], StorageQuotaAccount.prototype, "used_bytes", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "bigint", default: "0" }),
    tslib_1.__metadata("design:type", String)
], StorageQuotaAccount.prototype, "reserved_bytes", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "bigint", default: "0" }),
    tslib_1.__metadata("design:type", String)
], StorageQuotaAccount.prototype, "used_objects", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "bigint", default: "0" }),
    tslib_1.__metadata("design:type", String)
], StorageQuotaAccount.prototype, "reserved_objects", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ default: "inventory-required" }),
    tslib_1.__metadata("design:type", String)
], StorageQuotaAccount.prototype, "state", void 0);
exports.StorageQuotaAccount = StorageQuotaAccount = tslib_1.__decorate([
    (0, typeorm_1.Entity)({ name: "storage_quota_accounts" })
], StorageQuotaAccount);
//# sourceMappingURL=StorageQuotaAccount.js.map