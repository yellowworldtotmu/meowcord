"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ReconcileMigrationsAgain1776178641999 = void 0;
class ReconcileMigrationsAgain1776178641999 {
    name = "ReconcileMigrationsAgain1776178641999";
    async up(queryRunner) {
        // since we're no longer using syncDb()!
        await queryRunner.query(`ALTER TABLE "webhooks" DROP CONSTRAINT IF EXISTS "fk_d64f38834fa676f6caa4786ddd6"`);
    }
    async down(queryRunner) {
        console.log("no.");
    }
}
exports.ReconcileMigrationsAgain1776178641999 = ReconcileMigrationsAgain1776178641999;
//# sourceMappingURL=177617864199-ReconcileMigrationsAgain.js.map