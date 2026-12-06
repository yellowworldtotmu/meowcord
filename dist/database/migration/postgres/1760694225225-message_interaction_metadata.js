"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.MessageInteractionMetadata1760694225225 = void 0;
class MessageInteractionMetadata1760694225225 {
    name = "MessageInteractionMetadata1760694225225";
    async up(queryRunner) {
        await queryRunner.query(`ALTER TABLE "messages" ADD "interaction_metadata" text`);
    }
    async down(queryRunner) {
        await queryRunner.query(`ALTER TABLE "messages" DROP COLUMN "interaction_metadata"`);
    }
}
exports.MessageInteractionMetadata1760694225225 = MessageInteractionMetadata1760694225225;
//# sourceMappingURL=1760694225225-message_interaction_metadata.js.map