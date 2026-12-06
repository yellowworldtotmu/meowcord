"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.MessagePollObject1720157926878 = void 0;
class MessagePollObject1720157926878 {
    name = "MessagePollObject1720157926878";
    async up(queryRunner) {
        await queryRunner.query("ALTER TABLE messages ADD poll text NULL");
    }
    async down(queryRunner) {
        await queryRunner.query("ALTER TABLE messages DROP COLUMN poll");
    }
}
exports.MessagePollObject1720157926878 = MessagePollObject1720157926878;
//# sourceMappingURL=1720157926878-messagePollObject.js.map