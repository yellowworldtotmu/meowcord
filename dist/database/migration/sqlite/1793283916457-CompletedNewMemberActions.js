"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CompletedNewMemberActions1793283916457 = void 0;
const hasColumn = async (queryRunner, table, name) => {
    const rows = await queryRunner.query(`PRAGMA table_info("${table}")`);
    return rows.some((row) => row.name === name);
};
class CompletedNewMemberActions1793283916457 {
    name = "CompletedNewMemberActions1793283916457";
    async up(queryRunner) {
        if (!(await hasColumn(queryRunner, "members", "completed_new_member_actions")))
            await queryRunner.query(`ALTER TABLE "members" ADD COLUMN "completed_new_member_actions" text`);
    }
    async down(queryRunner) {
        if (await hasColumn(queryRunner, "members", "completed_new_member_actions"))
            await queryRunner.query(`ALTER TABLE "members" DROP COLUMN "completed_new_member_actions"`);
    }
}
exports.CompletedNewMemberActions1793283916457 = CompletedNewMemberActions1793283916457;
//# sourceMappingURL=1793283916457-CompletedNewMemberActions.js.map