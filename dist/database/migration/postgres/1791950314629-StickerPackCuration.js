"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.StickerPackCuration1791950314629 = void 0;
class StickerPackCuration1791950314629 {
    name = "StickerPackCuration1791950314629";
    async up(queryRunner) {
        await queryRunner.query(`ALTER TABLE "sticker_packs" ADD COLUMN IF NOT EXISTS "position" integer NOT NULL DEFAULT 0`);
        await queryRunner.query(`ALTER TABLE "sticker_packs" ADD COLUMN IF NOT EXISTS "hidden" boolean NOT NULL DEFAULT false`);
        await queryRunner.query(`ALTER TABLE "stickers" ADD COLUMN IF NOT EXISTS "pack_upload" boolean NOT NULL DEFAULT false`);
    }
    async down(queryRunner) {
        await queryRunner.query(`ALTER TABLE "stickers" DROP COLUMN IF EXISTS "pack_upload"`);
        await queryRunner.query(`ALTER TABLE "sticker_packs" DROP COLUMN IF EXISTS "hidden"`);
        await queryRunner.query(`ALTER TABLE "sticker_packs" DROP COLUMN IF EXISTS "position"`);
    }
}
exports.StickerPackCuration1791950314629 = StickerPackCuration1791950314629;
//# sourceMappingURL=1791950314629-StickerPackCuration.js.map