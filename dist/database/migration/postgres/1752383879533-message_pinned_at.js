"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.MessagePinnedAt1752383879533 = void 0;
class MessagePinnedAt1752383879533 {
    name = "MessagePinnedAt1752383879533";
    async up(queryRunner) {
        await queryRunner.query(`ALTER TABLE "messages" ADD "pinned_at" TIMESTAMP`);
        await queryRunner.query(`UPDATE "messages" SET "pinned_at" = NOW() WHERE "pinned" = true`);
        await queryRunner.query(`ALTER TABLE "messages" DROP COLUMN "pinned"`);
    }
    async down(queryRunner) {
        await queryRunner.query(`ALTER TABLE "messages" ADD "pinned" boolean`);
        await queryRunner.query(`UPDATE "messages" SET "pinned" = true WHERE "pinned_at" IS NOT NULL`);
        await queryRunner.query(`ALTER TABLE "messages" DROP COLUMN "pinned_at"`);
    }
}
exports.MessagePinnedAt1752383879533 = MessagePinnedAt1752383879533;
//# sourceMappingURL=1752383879533-message_pinned_at.js.map