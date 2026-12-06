"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AvatarCornerRadius1793528461307 = void 0;
class AvatarCornerRadius1793528461307 {
    name = "AvatarCornerRadius1793528461307";
    async up(queryRunner) {
        await queryRunner.query(`ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "avatar_corner_radius" integer`);
    }
    async down(queryRunner) {
        await queryRunner.query(`ALTER TABLE "users" DROP COLUMN IF EXISTS "avatar_corner_radius"`);
    }
}
exports.AvatarCornerRadius1793528461307 = AvatarCornerRadius1793528461307;
//# sourceMappingURL=1793528461307-AvatarCornerRadius.js.map