"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Int8PrimaryKeysStickerPacks1776178642007 = void 0;
class Int8PrimaryKeysStickerPacks1776178642007 {
    name = "Int8PrimaryKeysStickerPacks1776178642007";
    async up(queryRunner) {
        await this.convertPks(queryRunner, "int8");
    }
    async down(queryRunner) {
        await this.convertPks(queryRunner, "varchar");
    }
    async convertPks(queryRunner, to) {
        // sticker_packs
        // -> stickers
        await queryRunner.query(`ALTER TABLE stickers DROP CONSTRAINT "FK_e7cfa5cefa6661b3fb8fda8ce69";`); //pack_id
        await queryRunner.query(`ALTER TABLE stickers ALTER COLUMN pack_id TYPE ${to} USING pack_id::${to}`);
        // and finally, cleanup
        await queryRunner.query(`ALTER TABLE sticker_packs ALTER COLUMN id TYPE ${to} USING id::${to};`);
        await queryRunner.query(`ALTER TABLE public.stickers ADD CONSTRAINT "FK_e7cfa5cefa6661b3fb8fda8ce69" FOREIGN KEY (pack_id) REFERENCES sticker_packs(id) ON DELETE CASCADE;`);
    }
}
exports.Int8PrimaryKeysStickerPacks1776178642007 = Int8PrimaryKeysStickerPacks1776178642007;
//# sourceMappingURL=1776178642007-Int8PrimaryKeysStickerPacks.js.map