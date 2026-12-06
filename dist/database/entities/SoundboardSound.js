"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SoundboardSound = void 0;
const tslib_1 = require("tslib");
const typeorm_1 = require("typeorm");
const BaseClass_1 = require("./BaseClass");
const Guild_1 = require("./Guild");
const User_1 = require("./User");
let SoundboardSound = class SoundboardSound extends BaseClass_1.BaseClass {
    guild_id;
    guild;
    name;
    volume;
    emoji_id;
    emoji_name;
    user_id;
    user;
    available;
    toJSON() {
        return {
            sound_id: this.id,
            name: this.name,
            volume: this.volume,
            emoji_id: this.emoji_id ?? null,
            emoji_name: this.emoji_name ?? null,
            guild_id: this.guild_id,
            available: this.available,
            user_id: this.user_id ?? undefined,
            user: this.user?.toPublicUser?.() ?? undefined,
        };
    }
};
exports.SoundboardSound = SoundboardSound;
tslib_1.__decorate([
    (0, typeorm_1.Index)(),
    (0, typeorm_1.Column)({ type: "int8" }),
    tslib_1.__metadata("design:type", String)
], SoundboardSound.prototype, "guild_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.JoinColumn)({ name: "guild_id", foreignKeyConstraintName: "FK_soundboard_sound_guild_id" }),
    (0, typeorm_1.ManyToOne)(() => Guild_1.Guild, { onDelete: "CASCADE" }),
    tslib_1.__metadata("design:type", Guild_1.Guild)
], SoundboardSound.prototype, "guild", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)(),
    tslib_1.__metadata("design:type", String)
], SoundboardSound.prototype, "name", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "double precision", default: 1 }),
    tslib_1.__metadata("design:type", Number)
], SoundboardSound.prototype, "volume", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "int8", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], SoundboardSound.prototype, "emoji_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "varchar", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], SoundboardSound.prototype, "emoji_name", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ type: "int8", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], SoundboardSound.prototype, "user_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.JoinColumn)({ name: "user_id", foreignKeyConstraintName: "FK_soundboard_sound_user_id" }),
    (0, typeorm_1.ManyToOne)(() => User_1.User, { onDelete: "SET NULL", nullable: true }),
    tslib_1.__metadata("design:type", Object)
], SoundboardSound.prototype, "user", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ default: true }),
    tslib_1.__metadata("design:type", Boolean)
], SoundboardSound.prototype, "available", void 0);
exports.SoundboardSound = SoundboardSound = tslib_1.__decorate([
    (0, typeorm_1.Entity)({
        name: "soundboard_sounds",
    })
], SoundboardSound);
//# sourceMappingURL=SoundboardSound.js.map