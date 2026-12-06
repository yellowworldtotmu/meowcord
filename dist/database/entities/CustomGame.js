"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CustomGame = void 0;
const tslib_1 = require("tslib");
const typeorm_1 = require("typeorm");
const BaseClass_1 = require("./BaseClass");
// a game the instance's admins added; it shows up next to discord's detectable games wherever users pick games,
// such as the games on their profile or their server's profile
let CustomGame = class CustomGame extends BaseClass_1.BaseClass {
    name;
    aliases = [];
    icon_hash;
    cover_image_hash;
    created_by;
    created_at = new Date();
};
exports.CustomGame = CustomGame;
tslib_1.__decorate([
    (0, typeorm_1.Column)(),
    tslib_1.__metadata("design:type", String)
], CustomGame.prototype, "name", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "jsonb", default: [] }),
    tslib_1.__metadata("design:type", Array)
], CustomGame.prototype, "aliases", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "character varying", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], CustomGame.prototype, "icon_hash", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "character varying", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], CustomGame.prototype, "cover_image_hash", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "int8", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], CustomGame.prototype, "created_by", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "timestamptz", default: () => "now()" }),
    tslib_1.__metadata("design:type", Date)
], CustomGame.prototype, "created_at", void 0);
exports.CustomGame = CustomGame = tslib_1.__decorate([
    (0, typeorm_1.Entity)({
        name: "custom_games",
    })
], CustomGame);
//# sourceMappingURL=CustomGame.js.map