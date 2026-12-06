"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.DropExtendedSettings1765967660704 = void 0;
class DropExtendedSettings1765967660704 {
    name = "DropExtendedSettings1765967660704";
    async up(queryRunner) {
        await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "extended_settings"`);
    }
    async down(queryRunner) {
        await queryRunner.query(`ALTER TABLE "users" ADD "extended_settings" text NOT NULL`);
    }
}
exports.DropExtendedSettings1765967660704 = DropExtendedSettings1765967660704;
//# sourceMappingURL=1765967660704-DropExtendedSettings.js.map