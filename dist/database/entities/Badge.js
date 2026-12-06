"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Badge = void 0;
const tslib_1 = require("tslib");
const typeorm_1 = require("typeorm");
const BaseClass_1 = require("./BaseClass");
let Badge = class Badge extends BaseClass_1.BaseClassWithoutId {
    id;
    description;
    icon;
    link;
};
exports.Badge = Badge;
tslib_1.__decorate([
    (0, typeorm_1.Column)({ primary: true }),
    tslib_1.__metadata("design:type", String)
], Badge.prototype, "id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)(),
    tslib_1.__metadata("design:type", String)
], Badge.prototype, "description", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)(),
    tslib_1.__metadata("design:type", String)
], Badge.prototype, "icon", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    tslib_1.__metadata("design:type", String)
], Badge.prototype, "link", void 0);
exports.Badge = Badge = tslib_1.__decorate([
    (0, typeorm_1.Entity)({
        name: "badges",
    })
], Badge);
//# sourceMappingURL=Badge.js.map