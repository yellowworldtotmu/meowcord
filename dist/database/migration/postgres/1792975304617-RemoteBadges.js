"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.RemoteBadges1792975304617 = void 0;
class RemoteBadges1792975304617 {
    name = "RemoteBadges1792975304617";
    async up(queryRunner) {
        await queryRunner.query(`ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "remote_badges" jsonb`);
    }
    async down(queryRunner) {
        await queryRunner.query(`ALTER TABLE "users" DROP COLUMN IF EXISTS "remote_badges"`);
    }
}
exports.RemoteBadges1792975304617 = RemoteBadges1792975304617;
//# sourceMappingURL=1792975304617-RemoteBadges.js.map