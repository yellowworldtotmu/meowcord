"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.EmbedCacheCreatedAt1772404321403 = void 0;
class EmbedCacheCreatedAt1772404321403 {
    name = "EmbedCacheCreatedAt1772404321403";
    async up(queryRunner) {
        await queryRunner.query(`ALTER TABLE "embed_cache" ALTER COLUMN "embed" DROP NOT NULL;`);
        await queryRunner.query(`ALTER TABLE "embed_cache" ADD "embeds" text NULL;`);
    }
    async down(queryRunner) {
        await queryRunner.query(`ALTER TABLE "embed_cache" DROP COLUMN "embeds"`);
        await queryRunner.query(`UPDATE "embed_cache" SET "embed" = '{}' WHERE "embed" IS NULL;`);
        await queryRunner.query(`ALTER TABLE "embed_cache" ALTER COLUMN "embed" SET NOT NULL;`);
    }
}
exports.EmbedCacheCreatedAt1772404321403 = EmbedCacheCreatedAt1772404321403;
//# sourceMappingURL=1772404321403-EmbedCacheMultiEmbed.js.map