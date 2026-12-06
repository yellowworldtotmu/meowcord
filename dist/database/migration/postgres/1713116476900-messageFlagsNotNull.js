"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.MessageFlagsNotNull1713116476900 = void 0;
class MessageFlagsNotNull1713116476900 {
    name = "MessageFlagsNotNull1713116476900";
    async up(queryRunner) {
        await queryRunner.query("ALTER TABLE messages RENAME COLUMN flags TO flags_old;");
        await queryRunner.query("ALTER TABLE messages ADD COLUMN flags integer NOT NULL DEFAULT 0;");
        await queryRunner.query("UPDATE messages SET flags = COALESCE(flags_old, 0);");
        await queryRunner.query("ALTER TABLE messages DROP COLUMN flags_old;");
    }
    async down(queryRunner) {
        await queryRunner.query("ALTER TABLE messages RENAME COLUMN flags TO flags_new;");
        await queryRunner.query("ALTER TABLE messages ADD COLUMN flags integer;");
        await queryRunner.query("UPDATE messages SET flags = flags_new;");
        await queryRunner.query("ALTER TABLE messages DROP COLUMN flags_new;");
    }
}
exports.MessageFlagsNotNull1713116476900 = MessageFlagsNotNull1713116476900;
//# sourceMappingURL=1713116476900-messageFlagsNotNull.js.map