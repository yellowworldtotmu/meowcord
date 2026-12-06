"use strict";
var SecurityKey_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.SecurityKey = void 0;
const tslib_1 = require("tslib");
const typeorm_1 = require("typeorm");
const BaseClass_1 = require("./BaseClass");
const User_1 = require("./User");
let SecurityKey = SecurityKey_1 = class SecurityKey extends BaseClass_1.BaseClass {
    user_id;
    user;
    key_id;
    public_key;
    counter;
    name;
    static async authenticatorTypes(user_id) {
        const [keys, user] = await Promise.all([
            SecurityKey_1.count({ where: { user_id } }),
            User_1.User.findOne({
                where: { id: user_id },
                select: { id: true, mfa_enabled: true, totp_secret: true, flags: true, phone: true },
            }),
        ]);
        const totp = !!(user?.mfa_enabled && user.totp_secret);
        const sms = totp && !!user?.phone && (BigInt(String(user.flags ?? 0)) & 16n) === 16n;
        return [...(keys ? [1] : []), ...(totp ? [2] : []), ...(sms ? [3] : [])];
    }
};
exports.SecurityKey = SecurityKey;
tslib_1.__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    tslib_1.__metadata("design:type", String)
], SecurityKey.prototype, "user_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.JoinColumn)({ name: "user_id", foreignKeyConstraintName: "FK_security_key_user_id" }),
    (0, typeorm_1.ManyToOne)(() => User_1.User, {
        onDelete: "CASCADE",
    }),
    tslib_1.__metadata("design:type", User_1.User)
], SecurityKey.prototype, "user", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)(),
    tslib_1.__metadata("design:type", String)
], SecurityKey.prototype, "key_id", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)(),
    tslib_1.__metadata("design:type", String)
], SecurityKey.prototype, "public_key", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)(),
    tslib_1.__metadata("design:type", Number)
], SecurityKey.prototype, "counter", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)(),
    tslib_1.__metadata("design:type", String)
], SecurityKey.prototype, "name", void 0);
exports.SecurityKey = SecurityKey = SecurityKey_1 = tslib_1.__decorate([
    (0, typeorm_1.Entity)({
        name: "security_keys",
    })
], SecurityKey);
//# sourceMappingURL=SecurityKey.js.map