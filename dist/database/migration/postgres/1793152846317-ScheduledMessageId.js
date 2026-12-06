"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ScheduledMessageId1793152846317 = void 0;
class ScheduledMessageId1793152846317 {
    name = "ScheduledMessageId1793152846317";
    async up(queryRunner) {
        await queryRunner.query(`ALTER TABLE "scheduled_messages" ADD COLUMN IF NOT EXISTS "message_id" bigint`);
    }
    async down(queryRunner) {
        await queryRunner.query(`ALTER TABLE "scheduled_messages" DROP COLUMN IF EXISTS "message_id"`);
    }
}
exports.ScheduledMessageId1793152846317 = ScheduledMessageId1793152846317;
//# sourceMappingURL=1793152846317-ScheduledMessageId.js.map