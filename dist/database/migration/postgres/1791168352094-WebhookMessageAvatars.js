"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.WebhookMessageAvatars1791168352094 = void 0;
class WebhookMessageAvatars1791168352094 {
    name = "WebhookMessageAvatars1791168352094";
    async up(queryRunner) {
        await queryRunner.query(`UPDATE "messages" m
            SET "avatar" = u."avatar"
            FROM "users" u
            WHERE m."webhook_id" IS NOT NULL
                AND m."avatar" IS NULL
                AND u."id" = m."webhook_id"
                AND u."avatar" IS NOT NULL`);
    }
    async down() { }
}
exports.WebhookMessageAvatars1791168352094 = WebhookMessageAvatars1791168352094;
//# sourceMappingURL=1791168352094-WebhookMessageAvatars.js.map