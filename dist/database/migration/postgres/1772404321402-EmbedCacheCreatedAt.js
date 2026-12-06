"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.EmbedCacheCreatedAt1772404321402 = void 0;
class EmbedCacheCreatedAt1772404321402 {
    name = "EmbedCacheCreatedAt1772404321402";
    async up(queryRunner) {
        await queryRunner.query(`ALTER TABLE "embed_cache" ADD "created_at" timestamp with time zone DEFAULT now();`);
    }
    async down(queryRunner) {
        await queryRunner.query(`ALTER TABLE "embed_cache" DROP COLUMN "created_at"`);
    }
}
exports.EmbedCacheCreatedAt1772404321402 = EmbedCacheCreatedAt1772404321402;
//# sourceMappingURL=1772404321402-EmbedCacheCreatedAt.js.map