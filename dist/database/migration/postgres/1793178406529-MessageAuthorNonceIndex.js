"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.MessageAuthorNonceIndex1793178406529 = void 0;
class MessageAuthorNonceIndex1793178406529 {
    name = "MessageAuthorNonceIndex1793178406529";
    async up(queryRunner) {
        await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_messages_author_nonce" ON "messages" ("author_id", "nonce") WHERE "nonce" IS NOT NULL`);
    }
    async down(queryRunner) {
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_messages_author_nonce"`);
    }
}
exports.MessageAuthorNonceIndex1793178406529 = MessageAuthorNonceIndex1793178406529;
//# sourceMappingURL=1793178406529-MessageAuthorNonceIndex.js.map