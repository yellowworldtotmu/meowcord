"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.BlockedUserWarningDismissal1793281574629 = void 0;
const hasColumn = async (queryRunner, table, name) => {
    const rows = await queryRunner.query(`PRAGMA table_info("${table}")`);
    return rows.some((row) => row.name === name);
};
class BlockedUserWarningDismissal1793281574629 {
    name = "BlockedUserWarningDismissal1793281574629";
    async up(queryRunner) {
        if (!(await hasColumn(queryRunner, "recipients", "blocked_user_warning_dismissed")))
            await queryRunner.query(`ALTER TABLE "recipients" ADD COLUMN "blocked_user_warning_dismissed" boolean NOT NULL DEFAULT (0)`);
    }
    async down(queryRunner) {
        if (await hasColumn(queryRunner, "recipients", "blocked_user_warning_dismissed"))
            await queryRunner.query(`ALTER TABLE "recipients" DROP COLUMN "blocked_user_warning_dismissed"`);
    }
}
exports.BlockedUserWarningDismissal1793281574629 = BlockedUserWarningDismissal1793281574629;
//# sourceMappingURL=1793281574629-BlockedUserWarningDismissal.js.map