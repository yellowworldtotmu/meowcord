"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.WebhookSourceChannel1723644478176 = void 0;
class WebhookSourceChannel1723644478176 {
    name = "WebhookSourceChannel1723644478176";
    async up(queryRunner) {
        await queryRunner.query("ALTER TABLE webhooks ADD COLUMN source_channel_id VARCHAR(255) NULL DEFAULT NULL");
        await queryRunner.query("ALTER TABLE webhooks ADD CONSTRAINT FK_d64f38834fa676f6caa4786ddd6 FOREIGN KEY (source_channel_id) REFERENCES channels (id) ON UPDATE NO ACTION ON DELETE CASCADE");
    }
    async down(queryRunner) {
        await queryRunner.query("ALTER TABLE webhooks DROP CONSTRAINT FK_d64f38834fa676f6caa4786ddd6");
        await queryRunner.query("ALTER TABLE webhooks DROP COLUMN source_channel_id");
    }
}
exports.WebhookSourceChannel1723644478176 = WebhookSourceChannel1723644478176;
//# sourceMappingURL=1723644478176-webhookSourceChannel.js.map