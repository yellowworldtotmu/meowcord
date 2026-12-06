"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AvatarDecoration = void 0;
const tslib_1 = require("tslib");
const typeorm_1 = require("typeorm");
const BaseClass_1 = require("./BaseClass");
const User_1 = require("./User");
const Member_1 = require("./Member");
let AvatarDecoration = class AvatarDecoration extends BaseClass_1.BaseClass {
    asset;
    approved;
    uploader_id;
    uploader;
    // access controls
    public; // anyone can use
    allowed_user_ids;
    allowed_guild_ids;
    allowed_role_ids;
    toJSON() {
        return {
            asset: this.asset,
            sku_id: this.id,
            expires_at: null,
        };
    }
    toPublicAvatarDecoration(opts) {
        return {
            id: this.id,
            approved: this.approved,
            uploader: this.uploader.toPartialUser(),
            public: this.public,
            available: opts?.available ?? this.public,
        };
    }
    async canUseAvatarDecoration(user_id) {
        if (!this.approved)
            return false;
        if (this.uploader_id == user_id)
            return true;
        if (this.allowed_user_ids.includes(user_id))
            return true;
        let memberships;
        if (this.allowed_guild_ids.length > 0) {
            memberships ??= await Member_1.Member.find({
                select: { guild_id: true, roles: { id: true } },
                where: { id: user_id },
                relations: { roles: true },
            });
            const guildIds = memberships.map((x) => x.guild_id);
            for (const allowedGuildId of this.allowed_guild_ids)
                if (guildIds.includes(allowedGuildId))
                    return true;
        }
        if (this.allowed_role_ids.length > 0) {
            memberships ??= await Member_1.Member.find({
                select: { guild_id: true, roles: true },
                where: { id: user_id },
            });
            const roleIds = memberships.flatMap((x) => x.roles.map((x) => x.id));
            for (const allowedRoleId of this.allowed_role_ids)
                if (roleIds.includes(allowedRoleId))
                    return true;
        }
        return false;
    }
};
exports.AvatarDecoration = AvatarDecoration;
tslib_1.__decorate([
    (0, typeorm_1.Column)({}),
    tslib_1.__metadata("design:type", String)
], AvatarDecoration.prototype, "asset", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ default: false }),
    tslib_1.__metadata("design:type", Boolean)
], AvatarDecoration.prototype, "approved", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    (0, typeorm_1.Index)("IDX_avatar_decoration_uploader_id"),
    tslib_1.__metadata("design:type", String)
], AvatarDecoration.prototype, "uploader_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.JoinColumn)({ name: "uploader_id", foreignKeyConstraintName: "FK_avatar_decoration_uploader_id" }),
    (0, typeorm_1.ManyToOne)(() => User_1.User, { onDelete: "CASCADE" }),
    tslib_1.__metadata("design:type", User_1.User)
], AvatarDecoration.prototype, "uploader", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ default: false }),
    tslib_1.__metadata("design:type", Boolean)
], AvatarDecoration.prototype, "public", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ array: true, type: "int8" }),
    tslib_1.__metadata("design:type", Array)
], AvatarDecoration.prototype, "allowed_user_ids", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ array: true, type: "int8" }),
    tslib_1.__metadata("design:type", Array)
], AvatarDecoration.prototype, "allowed_guild_ids", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)({ array: true, type: "int8" }),
    tslib_1.__metadata("design:type", Array)
], AvatarDecoration.prototype, "allowed_role_ids", void 0);
exports.AvatarDecoration = AvatarDecoration = tslib_1.__decorate([
    (0, typeorm_1.Entity)({
        name: "avatar_decorations",
    })
], AvatarDecoration);
//# sourceMappingURL=AvatarDecoration.js.map