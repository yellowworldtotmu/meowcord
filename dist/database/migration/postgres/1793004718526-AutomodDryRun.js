"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AutomodDryRun1793004718526 = void 0;
class AutomodDryRun1793004718526 {
    name = "AutomodDryRun1793004718526";
    async up(queryRunner) {
        await queryRunner.query(`ALTER TABLE "automod_actions" ADD COLUMN IF NOT EXISTS "would_action" character varying`);
    }
    async down(queryRunner) {
        await queryRunner.query(`ALTER TABLE "automod_actions" DROP COLUMN IF EXISTS "would_action"`);
    }
}
exports.AutomodDryRun1793004718526 = AutomodDryRun1793004718526;
//# sourceMappingURL=1793004718526-AutomodDryRun.js.map