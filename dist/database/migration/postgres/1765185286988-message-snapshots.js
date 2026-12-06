"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.MessageSnapshots1765185286988 = void 0;
class MessageSnapshots1765185286988 {
    name = "MessageSnapshots1765185286988";
    async up(queryRunner) {
        await queryRunner.query(`ALTER TABLE "messages" ADD "message_snapshots" text NOT NULL DEFAULT '[]'`);
    }
    async down(queryRunner) {
        await queryRunner.query(`ALTER TABLE "messages" DROP COLUMN "message_snapshots"`);
    }
}
exports.MessageSnapshots1765185286988 = MessageSnapshots1765185286988;
//# sourceMappingURL=1765185286988-message-snapshots.js.map