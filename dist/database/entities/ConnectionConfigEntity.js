"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ConnectionConfigEntity = void 0;
const tslib_1 = require("tslib");
const typeorm_1 = require("typeorm");
const BaseClass_1 = require("./BaseClass");
let ConnectionConfigEntity = class ConnectionConfigEntity extends BaseClass_1.BaseClassWithoutId {
    key;
    value;
};
exports.ConnectionConfigEntity = ConnectionConfigEntity;
tslib_1.__decorate([
    (0, typeorm_1.PrimaryColumn)(),
    tslib_1.__metadata("design:type", String)
], ConnectionConfigEntity.prototype, "key", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "simple-json", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], ConnectionConfigEntity.prototype, "value", void 0);
exports.ConnectionConfigEntity = ConnectionConfigEntity = tslib_1.__decorate([
    (0, typeorm_1.Entity)({
        name: "connection_config",
    })
], ConnectionConfigEntity);
//# sourceMappingURL=ConnectionConfigEntity.js.map