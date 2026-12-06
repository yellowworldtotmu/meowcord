"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ScheduledMessageId1793152846317 = void 0;
const hasColumn = async (queryRunner, table, name) => {
    const rows = await queryRunner.query(`PRAGMA table_info("${table}")`);
    return rows.some((row) => row.name === name);
};
class ScheduledMessageId1793152846317 {
    name = "ScheduledMessageId1793152846317";
    async up(queryRunner) {
        if (!(await hasColumn(queryRunner, "scheduled_messages", "message_id")))
            await queryRunner.query(`ALTER TABLE "scheduled_messages" ADD COLUMN "message_id" int8`);
    }
    async down(queryRunner) {
        if (await hasColumn(queryRunner, "scheduled_messages", "message_id"))
            await queryRunner.query(`ALTER TABLE "scheduled_messages" DROP COLUMN "message_id"`);
    }
}
exports.ScheduledMessageId1793152846317 = ScheduledMessageId1793152846317;
//# sourceMappingURL=1793152846317-ScheduledMessageId.js.map