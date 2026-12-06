"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.RecipientMessageRequests1790940000000 = void 0;
class RecipientMessageRequests1790940000000 {
    name = "RecipientMessageRequests1790940000000";
    async up(queryRunner) {
        await queryRunner.query(`ALTER TABLE "recipients" ADD "message_request_timestamp" TIMESTAMP`);
    }
    async down(queryRunner) {
        await queryRunner.query(`ALTER TABLE "recipients" DROP COLUMN "message_request_timestamp"`);
    }
}
exports.RecipientMessageRequests1790940000000 = RecipientMessageRequests1790940000000;
//# sourceMappingURL=1790940000000-RecipientMessageRequests.js.map