"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SetRoleManagedDefault1771271159006 = void 0;
class SetRoleManagedDefault1771271159006 {
    name = "SetRoleManagedDefault1771271159006";
    async up(queryRunner) {
        await queryRunner.query(`ALTER TABLE "roles" ALTER COLUMN "managed" SET DEFAULT false`);
    }
    async down(queryRunner) {
        await queryRunner.query(`ALTER TABLE "roles" ALTER COLUMN "managed" DROP DEFAULT`);
    }
}
exports.SetRoleManagedDefault1771271159006 = SetRoleManagedDefault1771271159006;
//# sourceMappingURL=1771271159006-set-role-managed-default.js.map