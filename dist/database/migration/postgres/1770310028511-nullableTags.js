"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.NullableTags1770310028511 = void 0;
class NullableTags1770310028511 {
    name = "NullableTags1770310028511";
    async up(queryRunner) {
        await queryRunner.query(`ALTER TABLE "tags" ALTER COLUMN "emoji_id" DROP NOT NULL`);
        await queryRunner.query(`ALTER TABLE "tags" ALTER COLUMN "emoji_name" DROP NOT NULL`);
    }
    async down(queryRunner) {
        await queryRunner.query(`ALTER TABLE "tags" ALTER COLUMN "emoji_name" SET NOT NULL`);
        await queryRunner.query(`ALTER TABLE "tags" ALTER COLUMN "emoji_id" SET NOT NULL`);
    }
}
exports.NullableTags1770310028511 = NullableTags1770310028511;
//# sourceMappingURL=1770310028511-nullableTags.js.map