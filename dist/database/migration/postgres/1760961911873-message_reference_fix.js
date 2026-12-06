"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.MessageReferenceFix1760961911873 = void 0;
class MessageReferenceFix1760961911873 {
    name = "MessageReferenceFix1760961911873";
    async up(queryRunner) {
        await queryRunner.query(`ALTER TABLE "messages" DROP CONSTRAINT "FK_61a92bb65b302a76d9c1fcd3174"`);
        await queryRunner.query(`ALTER TABLE "messages" ADD CONSTRAINT "FK_61a92bb65b302a76d9c1fcd3174" FOREIGN KEY ("message_reference_id") REFERENCES "messages"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);
    }
    async down(queryRunner) {
        await queryRunner.query(`ALTER TABLE "messages" DROP CONSTRAINT "FK_61a92bb65b302a76d9c1fcd3174"`);
        await queryRunner.query(`ALTER TABLE "messages" ADD CONSTRAINT "FK_61a92bb65b302a76d9c1fcd3174" FOREIGN KEY ("message_reference_id") REFERENCES "messages"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
    }
}
exports.MessageReferenceFix1760961911873 = MessageReferenceFix1760961911873;
//# sourceMappingURL=1760961911873-message_reference_fix.js.map