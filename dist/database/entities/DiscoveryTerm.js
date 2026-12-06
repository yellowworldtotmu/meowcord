"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.DiscoveryTerm = void 0;
const tslib_1 = require("tslib");
const typeorm_1 = require("typeorm");
let DiscoveryTerm = class DiscoveryTerm extends typeorm_1.BaseEntity {
    term;
    guild_id;
    weight;
};
exports.DiscoveryTerm = DiscoveryTerm;
tslib_1.__decorate([
    (0, typeorm_1.PrimaryColumn)({ type: "varchar", length: 100 }),
    tslib_1.__metadata("design:type", String)
], DiscoveryTerm.prototype, "term", void 0);
tslib_1.__decorate([
    (0, typeorm_1.PrimaryColumn)({ type: "int8" }),
    tslib_1.__metadata("design:type", String)
], DiscoveryTerm.prototype, "guild_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "int2" }),
    tslib_1.__metadata("design:type", Number)
], DiscoveryTerm.prototype, "weight", void 0);
exports.DiscoveryTerm = DiscoveryTerm = tslib_1.__decorate([
    (0, typeorm_1.Entity)({ name: "discovery_terms" }),
    (0, typeorm_1.Index)("IDX_discovery_terms_guild_id", ["guild_id"])
], DiscoveryTerm);
//# sourceMappingURL=DiscoveryTerm.js.map