"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Emoji = void 0;
const tslib_1 = require("tslib");
const typeorm_1 = require("typeorm");
const BaseClass_1 = require("./BaseClass");
const Application_1 = require("./Application");
const Guild_1 = require("./Guild");
const User_1 = require("./User");
let Emoji = class Emoji extends BaseClass_1.BaseClass {
    animated;
    available; // whether this emoji can be used, may be false due to various reasons
    guild_id;
    guild;
    application_id;
    application;
    user_id;
    user;
    managed;
    name;
    version;
    require_colons;
    roles; // roles this emoji is whitelisted to (new discord feature?)
    groups; // user groups this emoji is whitelisted to (Spacebar extension)
    toJSON() {
        const json = super.toJSON();
        return { ...json, roles: json.roles ?? [], user: this.user?.toPublicUser?.() ?? undefined };
    }
};
exports.Emoji = Emoji;
tslib_1.__decorate([
    (0, typeorm_1.Column)(),
    tslib_1.__metadata("design:type", Boolean)
], Emoji.prototype, "animated", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)(),
    tslib_1.__metadata("design:type", Boolean)
], Emoji.prototype, "available", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    (0, typeorm_1.Index)("IDX_emojis_guild_id"),
    tslib_1.__metadata("design:type", Object)
], Emoji.prototype, "guild_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.JoinColumn)({ name: "guild_id", foreignKeyConstraintName: "FK_emoji_guild_id" }),
    (0, typeorm_1.ManyToOne)(() => Guild_1.Guild, (guild) => guild.emojis, {
        onDelete: "CASCADE",
        nullable: true,
    }),
    tslib_1.__metadata("design:type", Object)
], Emoji.prototype, "guild", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    tslib_1.__metadata("design:type", Object)
], Emoji.prototype, "application_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.JoinColumn)({ name: "application_id", foreignKeyConstraintName: "FK_emoji_application_id" }),
    (0, typeorm_1.ManyToOne)(() => Application_1.Application, (application) => application.emojis, {
        onDelete: "CASCADE",
        nullable: true,
    }),
    tslib_1.__metadata("design:type", Object)
], Emoji.prototype, "application", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    tslib_1.__metadata("design:type", String)
], Emoji.prototype, "user_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.JoinColumn)({ name: "user_id", foreignKeyConstraintName: "FK_emoji_user_id" }),
    (0, typeorm_1.ManyToOne)(() => User_1.User),
    tslib_1.__metadata("design:type", User_1.User)
], Emoji.prototype, "user", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)(),
    tslib_1.__metadata("design:type", Boolean)
], Emoji.prototype, "managed", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)(),
    tslib_1.__metadata("design:type", String)
], Emoji.prototype, "name", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "bigint", default: 0 }),
    tslib_1.__metadata("design:type", String)
], Emoji.prototype, "version", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)(),
    tslib_1.__metadata("design:type", Boolean)
], Emoji.prototype, "require_colons", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "int8", array: true }),
    tslib_1.__metadata("design:type", Array)
], Emoji.prototype, "roles", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "int8", array: true, nullable: true }),
    tslib_1.__metadata("design:type", Array)
], Emoji.prototype, "groups", void 0);
exports.Emoji = Emoji = tslib_1.__decorate([
    (0, typeorm_1.Entity)({
        name: "emojis",
    })
], Emoji);
//# sourceMappingURL=Emoji.js.map