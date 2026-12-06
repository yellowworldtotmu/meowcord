"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Categories = void 0;
const tslib_1 = require("tslib");
const typeorm_1 = require("typeorm");
const BaseClass_1 = require("./BaseClass");
// was this an old response format? Keeping for completeness sake
// [{
// 	"id": 16,
// 	"default": "Anime & Manga",
// 	"localizations": {
// 			"de": "Anime & Manga",
// 			"fr": "Anim\u00e9s et mangas",
// 			"ru": "\u0410\u043d\u0438\u043c\u0435 \u0438 \u043c\u0430\u043d\u0433\u0430"
// 		}
// 	},
// 	"is_primary": false/true
// }]
let Categories = class Categories extends BaseClass_1.BaseClassWithoutId {
    // Not using snowflake
    id;
    name;
    localizations;
    // Whether to show the category prominently (e.g. in a sidebar) instead of only secondary (e.g. in search results)
    is_primary;
    // TODO: was this removed?
    icon;
    toDiscoveryCategory(locale) {
        locale ??= "en-US";
        let name = this.name;
        if (locale in this.localizations)
            name = this.localizations[locale] ?? this.name;
        return {
            id: this.id,
            name: name,
            is_primary: this.is_primary,
        };
    }
};
exports.Categories = Categories;
tslib_1.__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)({ type: "int2" }),
    tslib_1.__metadata("design:type", Number)
], Categories.prototype, "id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    tslib_1.__metadata("design:type", String)
], Categories.prototype, "name", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "jsonb" }),
    tslib_1.__metadata("design:type", Object)
], Categories.prototype, "localizations", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    tslib_1.__metadata("design:type", Boolean)
], Categories.prototype, "is_primary", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    tslib_1.__metadata("design:type", String)
], Categories.prototype, "icon", void 0);
exports.Categories = Categories = tslib_1.__decorate([
    (0, typeorm_1.Entity)({
        name: "categories",
    })
], Categories);
//# sourceMappingURL=Categories.js.map