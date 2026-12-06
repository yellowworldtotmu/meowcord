"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AccountPreferences1791048273615 = void 0;
class AccountPreferences1791048273615 {
    name = "AccountPreferences1791048273615";
    async up(queryRunner) {
        await queryRunner.query(`ALTER TABLE "users" ADD "account_preferences" jsonb`);
    }
    async down(queryRunner) {
        await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "account_preferences"`);
    }
}
exports.AccountPreferences1791048273615 = AccountPreferences1791048273615;
//# sourceMappingURL=1791048273615-AccountPreferences.js.map