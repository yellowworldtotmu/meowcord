"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.FixGifStickersFormatType1762611552514 = void 0;
class FixGifStickersFormatType1762611552514 {
    name = "FixGifStickersFormatType1762611552514";
    async up(queryRunner) {
        await queryRunner.query(`UPDATE "stickers" SET "format_type" = 4 WHERE "format_type" = 0;`);
    }
    async down(queryRunner) {
        await queryRunner.query(`UPDATE "stickers" SET "format_type" = 0 WHERE "format_type" = 4;`);
    }
}
exports.FixGifStickersFormatType1762611552514 = FixGifStickersFormatType1762611552514;
//# sourceMappingURL=1762611552514-fix-gif-stickers-format_type.js.map