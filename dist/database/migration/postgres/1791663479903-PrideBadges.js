"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.PrideBadges1791663479903 = void 0;
class PrideBadges1791663479903 {
    name = "PrideBadges1791663479903";
    async up(queryRunner) {
        await queryRunner.query(`ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "pride_badges" text[] NOT NULL DEFAULT '{}'`);
    }
    async down(queryRunner) {
        await queryRunner.query(`ALTER TABLE "users" DROP COLUMN IF EXISTS "pride_badges"`);
    }
}
exports.PrideBadges1791663479903 = PrideBadges1791663479903;
//# sourceMappingURL=1791663479903-PrideBadges.js.map