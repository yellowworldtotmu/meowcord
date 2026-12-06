"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.MessageAuthorship1792896354187 = void 0;
class MessageAuthorship1792896354187 {
    name = "MessageAuthorship1792896354187";
    async up(queryRunner) {
        await queryRunner.query(`ALTER TABLE "messages" ADD COLUMN IF NOT EXISTS "authorship" text`);
    }
    async down(queryRunner) {
        await queryRunner.query(`ALTER TABLE "messages" DROP COLUMN IF EXISTS "authorship"`);
    }
}
exports.MessageAuthorship1792896354187 = MessageAuthorship1792896354187;
//# sourceMappingURL=1792896354187-MessageAuthorship.js.map