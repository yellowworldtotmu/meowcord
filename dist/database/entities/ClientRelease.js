"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ClientRelease = void 0;
const tslib_1 = require("tslib");
const typeorm_1 = require("typeorm");
const BaseClass_1 = require("./BaseClass");
let ClientRelease = class ClientRelease extends BaseClass_1.BaseClass {
    name;
    pub_date;
    url;
    platform;
    enabled;
    notes;
};
exports.ClientRelease = ClientRelease;
tslib_1.__decorate([
    (0, typeorm_1.Column)(),
    tslib_1.__metadata("design:type", String)
], ClientRelease.prototype, "name", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)(),
    tslib_1.__metadata("design:type", Date)
], ClientRelease.prototype, "pub_date", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)(),
    tslib_1.__metadata("design:type", String)
], ClientRelease.prototype, "url", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)(),
    tslib_1.__metadata("design:type", String)
], ClientRelease.prototype, "platform", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)(),
    tslib_1.__metadata("design:type", Boolean)
], ClientRelease.prototype, "enabled", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    tslib_1.__metadata("design:type", String)
], ClientRelease.prototype, "notes", void 0);
exports.ClientRelease = ClientRelease = tslib_1.__decorate([
    (0, typeorm_1.Entity)({
        name: "client_release",
    })
], ClientRelease);
//# sourceMappingURL=ClientRelease.js.map