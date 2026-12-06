"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.StatusComponent = void 0;
const tslib_1 = require("tslib");
const typeorm_1 = require("typeorm");
const BaseClass_1 = require("./BaseClass");
let StatusComponent = class StatusComponent extends BaseClass_1.BaseClass {
    name;
    description;
    status = "operational";
    position = 0;
    updated_at = new Date();
};
exports.StatusComponent = StatusComponent;
tslib_1.__decorate([
    (0, typeorm_1.Column)(),
    tslib_1.__metadata("design:type", String)
], StatusComponent.prototype, "name", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "text", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], StatusComponent.prototype, "description", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "varchar", default: "operational" }),
    tslib_1.__metadata("design:type", String)
], StatusComponent.prototype, "status", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ default: 0 }),
    tslib_1.__metadata("design:type", Number)
], StatusComponent.prototype, "position", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "timestamptz", default: () => "now()" }),
    tslib_1.__metadata("design:type", Date)
], StatusComponent.prototype, "updated_at", void 0);
exports.StatusComponent = StatusComponent = tslib_1.__decorate([
    (0, typeorm_1.Entity)({
        name: "status_components",
    })
], StatusComponent);
//# sourceMappingURL=StatusComponent.js.map