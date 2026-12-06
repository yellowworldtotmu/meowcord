"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.EmbedCache = void 0;
const tslib_1 = require("tslib");
const BaseClass_1 = require("./BaseClass");
const typeorm_1 = require("typeorm");
let EmbedCache = class EmbedCache extends BaseClass_1.BaseClass {
    url;
    embed;
    embeds;
    createdAt;
};
exports.EmbedCache = EmbedCache;
tslib_1.__decorate([
    (0, typeorm_1.Column)(),
    tslib_1.__metadata("design:type", String)
], EmbedCache.prototype, "url", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "jsonb", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], EmbedCache.prototype, "embed", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "jsonb", nullable: true }),
    tslib_1.__metadata("design:type", Array)
], EmbedCache.prototype, "embeds", void 0);
tslib_1.__decorate([
    (0, typeorm_1.CreateDateColumn)({ name: "created_at", type: "timestamp with time zone" }),
    tslib_1.__metadata("design:type", Date)
], EmbedCache.prototype, "createdAt", void 0);
exports.EmbedCache = EmbedCache = tslib_1.__decorate([
    (0, typeorm_1.Entity)({
        name: "embed_cache",
    })
], EmbedCache);
//# sourceMappingURL=EmbedCache.js.map