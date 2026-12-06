"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.DropE2eeOptOut1791940000000 = void 0;
// encryption can no longer be switched off for a chat, so the column that recorded it goes away. Chats that had been
// switched off are encrypted again with their next message.
class DropE2eeOptOut1791940000000 {
    name = "DropE2eeOptOut1791940000000";
    async up(queryRunner) {
        await queryRunner.query(`ALTER TABLE "channels" DROP COLUMN IF EXISTS "e2ee_disabled_at"`);
    }
    async down(queryRunner) {
        await queryRunner.query(`ALTER TABLE "channels" ADD COLUMN IF NOT EXISTS "e2ee_disabled_at" TIMESTAMP WITH TIME ZONE`);
    }
}
exports.DropE2eeOptOut1791940000000 = DropE2eeOptOut1791940000000;
//# sourceMappingURL=1791940000000-DropE2eeOptOut.js.map