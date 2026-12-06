"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.MentionInboxIndexes1791158264930 = void 0;
class MentionInboxIndexes1791158264930 {
    name = "MentionInboxIndexes1791158264930";
    async up(queryRunner) {
        await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_messages_mention_everyone" ON "messages" ("id") WHERE "mention_everyone"`);
        await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_message_user_mentions_user_message" ON "message_user_mentions" ("user_id", "message_id")`);
        await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_message_role_mentions_role_message" ON "message_role_mentions" ("role_id", "message_id")`);
    }
    async down(queryRunner) {
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_message_role_mentions_role_message"`);
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_message_user_mentions_user_message"`);
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_messages_mention_everyone"`);
    }
}
exports.MentionInboxIndexes1791158264930 = MentionInboxIndexes1791158264930;
//# sourceMappingURL=1791158264930-MentionInboxIndexes.js.map