"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ReportMenu = void 0;
const tslib_1 = require("tslib");
const BaseClass_1 = require("./BaseClass");
const typeorm_1 = require("typeorm");
const ReportMenu_1 = require("@spacebar/schemas/api/reports/ReportMenu");
let ReportMenu = class ReportMenu extends BaseClass_1.BaseClass {
    type;
    variant;
    isCurrent;
    inherits;
    content;
};
exports.ReportMenu = ReportMenu;
tslib_1.__decorate([
    (0, typeorm_1.Column)(),
    tslib_1.__metadata("design:type", String)
], ReportMenu.prototype, "type", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)(),
    tslib_1.__metadata("design:type", String)
], ReportMenu.prototype, "variant", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)(),
    tslib_1.__metadata("design:type", Boolean)
], ReportMenu.prototype, "isCurrent", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    tslib_1.__metadata("design:type", String)
], ReportMenu.prototype, "inherits", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "jsonb" }),
    tslib_1.__metadata("design:type", Object)
], ReportMenu.prototype, "content", void 0);
exports.ReportMenu = ReportMenu = tslib_1.__decorate([
    (0, typeorm_1.Entity)({
        name: "report_menus",
    })
], ReportMenu);
//# sourceMappingURL=ReportMenu.js.map