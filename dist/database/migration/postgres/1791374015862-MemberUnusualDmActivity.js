"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.MemberUnusualDmActivity1791374015862 = void 0;
class MemberUnusualDmActivity1791374015862 {
    name = "MemberUnusualDmActivity1791374015862";
    async up(queryRunner) {
        await queryRunner.query(`ALTER TABLE "members" ADD COLUMN IF NOT EXISTS "unusual_dm_activity_until" TIMESTAMP WITH TIME ZONE`);
    }
    async down(queryRunner) {
        await queryRunner.query(`ALTER TABLE "members" DROP COLUMN IF EXISTS "unusual_dm_activity_until"`);
    }
}
exports.MemberUnusualDmActivity1791374015862 = MemberUnusualDmActivity1791374015862;
//# sourceMappingURL=1791374015862-MemberUnusualDmActivity.js.map