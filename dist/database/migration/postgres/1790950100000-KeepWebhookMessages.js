"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.KeepWebhookMessages1790950100000 = void 0;
class KeepWebhookMessages1790950100000 {
    name = "KeepWebhookMessages1790950100000";
    async up(queryRunner) {
        await queryRunner.query(`ALTER TABLE "messages" DROP CONSTRAINT IF EXISTS "FK_message_webhook_id"`);
    }
    async down(queryRunner) {
        await queryRunner.query(`DELETE FROM "messages" WHERE "webhook_id" IS NOT NULL AND "webhook_id" NOT IN (SELECT "id" FROM "webhooks")`);
        await queryRunner.query(`ALTER TABLE "messages" ADD CONSTRAINT "FK_message_webhook_id" FOREIGN KEY ("webhook_id") REFERENCES "webhooks"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
    }
}
exports.KeepWebhookMessages1790950100000 = KeepWebhookMessages1790950100000;
//# sourceMappingURL=1790950100000-KeepWebhookMessages.js.map