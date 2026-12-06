"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AutomodDryRun1793004718526 = void 0;
const hasColumn = async (queryRunner, table, name) => {
    const rows = await queryRunner.query(`PRAGMA table_info("${table}")`);
    return rows.some((row) => row.name === name);
};
class AutomodDryRun1793004718526 {
    name = "AutomodDryRun1793004718526";
    async up(queryRunner) {
        if (!(await hasColumn(queryRunner, "automod_actions", "would_action")))
            await queryRunner.query(`ALTER TABLE "automod_actions" ADD COLUMN "would_action" varchar`);
    }
    async down(queryRunner) {
        if (await hasColumn(queryRunner, "automod_actions", "would_action"))
            await queryRunner.query(`ALTER TABLE "automod_actions" DROP COLUMN "would_action"`);
    }
}
exports.AutomodDryRun1793004718526 = AutomodDryRun1793004718526;
//# sourceMappingURL=1793004718526-AutomodDryRun.js.map