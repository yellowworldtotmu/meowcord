"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.WebhookMessageProperties1721298824927 = void 0;
class WebhookMessageProperties1721298824927 {
    name = "WebhookMessageProperties1721298824927";
    async up(queryRunner) {
        await queryRunner.query("ALTER TABLE messages ADD username text NULL");
        await queryRunner.query("ALTER TABLE messages ADD avatar text NULL");
    }
    async down(queryRunner) {
        await queryRunner.query("ALTER TABLE messages DROP COLUMN username");
        await queryRunner.query("ALTER TABLE messages DROP COLUMN avatar");
    }
}
exports.WebhookMessageProperties1721298824927 = WebhookMessageProperties1721298824927;
//# sourceMappingURL=1721298824927-webhookMessageProperties.js.map