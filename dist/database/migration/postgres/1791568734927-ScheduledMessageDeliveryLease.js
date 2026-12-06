"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ScheduledMessageDeliveryLease1791568734927 = void 0;
class ScheduledMessageDeliveryLease1791568734927 {
    name = "ScheduledMessageDeliveryLease1791568734927";
    async up(queryRunner) {
        await queryRunner.query(`ALTER TABLE "scheduled_messages" ADD COLUMN IF NOT EXISTS "claim_token" uuid`);
        await queryRunner.query(`ALTER TABLE "scheduled_messages" ADD COLUMN IF NOT EXISTS "claim_until" timestamp with time zone`);
    }
    async down(queryRunner) {
        await queryRunner.query(`ALTER TABLE "scheduled_messages" DROP COLUMN IF EXISTS "claim_until"`);
        await queryRunner.query(`ALTER TABLE "scheduled_messages" DROP COLUMN IF EXISTS "claim_token"`);
    }
}
exports.ScheduledMessageDeliveryLease1791568734927 = ScheduledMessageDeliveryLease1791568734927;
//# sourceMappingURL=1791568734927-ScheduledMessageDeliveryLease.js.map