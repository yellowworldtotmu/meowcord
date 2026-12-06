"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.MessageSlowmodeIndex1791663478501 = void 0;
class MessageSlowmodeIndex1791663478501 {
    name = "MessageSlowmodeIndex1791663478501";
    async up(queryRunner) {
        await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_messages_slowmode_channel_author_timestamp" ON "messages" ("channel_id", "author_id", "timestamp" DESC) WHERE "webhook_id" IS NULL`);
    }
    async down(queryRunner) {
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_messages_slowmode_channel_author_timestamp"`);
    }
}
exports.MessageSlowmodeIndex1791663478501 = MessageSlowmodeIndex1791663478501;
//# sourceMappingURL=1791663478501-MessageSlowmodeIndex.js.map