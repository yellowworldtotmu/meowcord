"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.StorageInventoryRun = void 0;
const tslib_1 = require("tslib");
const typeorm_1 = require("typeorm");
let StorageInventoryRun = class StorageInventoryRun extends typeorm_1.BaseEntity {
    namespace;
    epoch;
    root_identity;
    barrier_digest;
    state;
    phase;
    error_code;
    policy;
    created_at;
    completed_at;
};
exports.StorageInventoryRun = StorageInventoryRun;
tslib_1.__decorate([
    (0, typeorm_1.PrimaryColumn)(),
    tslib_1.__metadata("design:type", String)
], StorageInventoryRun.prototype, "namespace", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)(),
    tslib_1.__metadata("design:type", String)
], StorageInventoryRun.prototype, "epoch", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)(),
    tslib_1.__metadata("design:type", String)
], StorageInventoryRun.prototype, "root_identity", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)(),
    tslib_1.__metadata("design:type", String)
], StorageInventoryRun.prototype, "barrier_digest", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ default: "running" }),
    tslib_1.__metadata("design:type", String)
], StorageInventoryRun.prototype, "state", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ default: "content" }),
    tslib_1.__metadata("design:type", String)
], StorageInventoryRun.prototype, "phase", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    tslib_1.__metadata("design:type", String)
], StorageInventoryRun.prototype, "error_code", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "jsonb" }),
    tslib_1.__metadata("design:type", Object)
], StorageInventoryRun.prototype, "policy", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "timestamp with time zone", default: () => "CURRENT_TIMESTAMP" }),
    tslib_1.__metadata("design:type", Date)
], StorageInventoryRun.prototype, "created_at", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "timestamp with time zone", nullable: true }),
    tslib_1.__metadata("design:type", Date)
], StorageInventoryRun.prototype, "completed_at", void 0);
exports.StorageInventoryRun = StorageInventoryRun = tslib_1.__decorate([
    (0, typeorm_1.Entity)({ name: "storage_inventory_runs" })
], StorageInventoryRun);
//# sourceMappingURL=StorageInventoryRun.js.map