"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.BackupCode = void 0;
exports.generateMfaBackupCodes = generateMfaBackupCodes;
const tslib_1 = require("tslib");
const typeorm_1 = require("typeorm");
const BaseClass_1 = require("./BaseClass");
const User_1 = require("./User");
const node_crypto_1 = tslib_1.__importDefault(require("node:crypto"));
const util_1 = require("@spacebar/util/util");
let BackupCode = class BackupCode extends BaseClass_1.BaseClass {
    user;
    code;
    consumed;
    expired;
};
exports.BackupCode = BackupCode;
tslib_1.__decorate([
    (0, typeorm_1.JoinColumn)({ name: "user_id", foreignKeyConstraintName: "FK_backup_code_user_id" }),
    (0, typeorm_1.ManyToOne)(() => User_1.User, { onDelete: "CASCADE" }),
    tslib_1.__metadata("design:type", User_1.User)
], BackupCode.prototype, "user", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)(),
    tslib_1.__metadata("design:type", String)
], BackupCode.prototype, "code", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)(),
    tslib_1.__metadata("design:type", Boolean)
], BackupCode.prototype, "consumed", void 0);
tslib_1.__decorate([
    (0, typeorm_1.Column)(),
    tslib_1.__metadata("design:type", Boolean)
], BackupCode.prototype, "expired", void 0);
exports.BackupCode = BackupCode = tslib_1.__decorate([
    (0, typeorm_1.Entity)({
        name: "backup_codes",
    })
], BackupCode);
function generateMfaBackupCodes(user_id) {
    const backup_codes = [];
    for (let i = 0; i < util_1.Config.get().security.mfaBackupCodeCount; i++) {
        const code = BackupCode.create({
            user: { id: user_id },
            code: node_crypto_1.default.randomBytes(4).toString("hex"), // 8 characters
            consumed: false,
            expired: false,
        });
        backup_codes.push(code);
    }
    return backup_codes;
}
//# sourceMappingURL=BackupCodes.js.map