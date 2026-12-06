"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.BlockedUserWarningDismissal1793281574629 = void 0;
class BlockedUserWarningDismissal1793281574629 {
    name = "BlockedUserWarningDismissal1793281574629";
    async up(queryRunner) {
        await queryRunner.query(`ALTER TABLE "recipients" ADD COLUMN IF NOT EXISTS "blocked_user_warning_dismissed" boolean NOT NULL DEFAULT false`);
    }
    async down(queryRunner) {
        await queryRunner.query(`ALTER TABLE "recipients" DROP COLUMN IF EXISTS "blocked_user_warning_dismissed"`);
    }
}
exports.BlockedUserWarningDismissal1793281574629 = BlockedUserWarningDismissal1793281574629;
//# sourceMappingURL=1793281574629-BlockedUserWarningDismissal.js.map