"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.MessageAuthorship1792896354187 = void 0;
const hasColumn = async (queryRunner, table, name) => {
    const rows = await queryRunner.query(`PRAGMA table_info("${table}")`);
    return rows.some((row) => row.name === name);
};
class MessageAuthorship1792896354187 {
    name = "MessageAuthorship1792896354187";
    async up(queryRunner) {
        if (!(await hasColumn(queryRunner, "messages", "authorship")))
            await queryRunner.query(`ALTER TABLE "messages" ADD COLUMN "authorship" text`);
    }
    async down(queryRunner) {
        if (await hasColumn(queryRunner, "messages", "authorship"))
            await queryRunner.query(`ALTER TABLE "messages" DROP COLUMN "authorship"`);
    }
}
exports.MessageAuthorship1792896354187 = MessageAuthorship1792896354187;
//# sourceMappingURL=1792896354187-MessageAuthorship.js.map