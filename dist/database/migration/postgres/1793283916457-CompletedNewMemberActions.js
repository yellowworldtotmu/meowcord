"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CompletedNewMemberActions1793283916457 = void 0;
class CompletedNewMemberActions1793283916457 {
    name = "CompletedNewMemberActions1793283916457";
    async up(queryRunner) {
        await queryRunner.query(`ALTER TABLE "members" ADD COLUMN IF NOT EXISTS "completed_new_member_actions" jsonb`);
    }
    async down(queryRunner) {
        await queryRunner.query(`ALTER TABLE "members" DROP COLUMN IF EXISTS "completed_new_member_actions"`);
    }
}
exports.CompletedNewMemberActions1793283916457 = CompletedNewMemberActions1793283916457;
//# sourceMappingURL=1793283916457-CompletedNewMemberActions.js.map