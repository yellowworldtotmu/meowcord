"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Role = void 0;
const tslib_1 = require("tslib");
const typeorm_1 = require("typeorm");
const BaseClass_1 = require("./BaseClass");
const Guild_1 = require("./Guild");
const schemas_1 = require("@spacebar/schemas");
let Role = class Role extends BaseClass_1.BaseClass {
    guild_id;
    guild;
    color;
    hoist;
    managed;
    mentionable;
    name;
    permissions;
    position;
    icon;
    unicode_emoji;
    tags;
    flags;
    version;
    colors;
    toJSON() {
        return {
            ...this,
            tags: this.tags ?? undefined,
        };
    }
};
exports.Role = Role;
tslib_1.__decorate([
    (0, typeorm_1.Column)(),
    (0, typeorm_1.Index)("IDX_roles_guild_id"),
    tslib_1.__metadata("design:type", String)
], Role.prototype, "guild_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.JoinColumn)({ name: "guild_id", foreignKeyConstraintName: "FK_role_guild_id" }),
    (0, typeorm_1.ManyToOne)(() => Guild_1.Guild, (guild) => guild.roles, {
        onDelete: "CASCADE",
    }),
    tslib_1.__metadata("design:type", Guild_1.Guild)
], Role.prototype, "guild", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)(),
    tslib_1.__metadata("design:type", Number)
], Role.prototype, "color", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)(),
    tslib_1.__metadata("design:type", Boolean)
], Role.prototype, "hoist", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ default: false }),
    tslib_1.__metadata("design:type", Boolean)
], Role.prototype, "managed", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)(),
    tslib_1.__metadata("design:type", Boolean)
], Role.prototype, "mentionable", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)(),
    tslib_1.__metadata("design:type", String)
], Role.prototype, "name", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)(),
    tslib_1.__metadata("design:type", String)
], Role.prototype, "permissions", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)(),
    tslib_1.__metadata("design:type", Number)
], Role.prototype, "position", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    tslib_1.__metadata("design:type", String)
], Role.prototype, "icon", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    tslib_1.__metadata("design:type", String)
], Role.prototype, "unicode_emoji", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "jsonb", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], Role.prototype, "tags", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ default: 0 }),
    tslib_1.__metadata("design:type", Number)
], Role.prototype, "flags", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "bigint", default: 0 }),
    tslib_1.__metadata("design:type", String)
], Role.prototype, "version", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: false, type: "jsonb" }),
    tslib_1.__metadata("design:type", schemas_1.RoleColors)
], Role.prototype, "colors", void 0);
exports.Role = Role = tslib_1.__decorate([
    (0, typeorm_1.Entity)({
        name: "roles",
    })
], Role);
//# sourceMappingURL=Role.js.map