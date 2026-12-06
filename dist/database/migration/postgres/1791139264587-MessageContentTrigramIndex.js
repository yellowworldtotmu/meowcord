"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.MessageContentTrigramIndex1791139264587 = void 0;
class MessageContentTrigramIndex1791139264587 {
    name = "MessageContentTrigramIndex1791139264587";
    async up(queryRunner) {
        await queryRunner.query(`DO $$ BEGIN CREATE EXTENSION IF NOT EXISTS pg_trgm; EXCEPTION WHEN OTHERS THEN RAISE NOTICE 'pg_trgm is unavailable, message search stays unindexed'; END $$`);
        await queryRunner.query(`DO $$ BEGIN IF EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'pg_trgm') THEN CREATE INDEX IF NOT EXISTS "IDX_messages_content_trgm" ON "messages" USING gin ("content" gin_trgm_ops); END IF; END $$`);
    }
    async down(queryRunner) {
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_messages_content_trgm"`);
    }
}
exports.MessageContentTrigramIndex1791139264587 = MessageContentTrigramIndex1791139264587;
//# sourceMappingURL=1791139264587-MessageContentTrigramIndex.js.map