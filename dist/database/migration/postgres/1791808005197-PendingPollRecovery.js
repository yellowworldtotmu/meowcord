"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.PendingPollRecovery1791808005197 = void 0;
class PendingPollRecovery1791808005197 {
    name = "PendingPollRecovery1791808005197";
    async up(queryRunner) {
        await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_messages_pending_polls" ON "messages" ("id")
            WHERE "poll" IS NOT NULL AND COALESCE("poll"->'results'->>'is_finalized', 'false') <> 'true'`);
    }
    async down(queryRunner) {
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_messages_pending_polls"`);
    }
}
exports.PendingPollRecovery1791808005197 = PendingPollRecovery1791808005197;
//# sourceMappingURL=1791808005197-PendingPollRecovery.js.map