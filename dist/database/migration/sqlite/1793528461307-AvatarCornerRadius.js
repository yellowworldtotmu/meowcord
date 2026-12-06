"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AvatarCornerRadius1793528461307 = void 0;
const hasColumn = async (queryRunner, table, name) => {
    const rows = await queryRunner.query(`PRAGMA table_info("${table}")`);
    return rows.some((row) => row.name === name);
};
class AvatarCornerRadius1793528461307 {
    name = "AvatarCornerRadius1793528461307";
    async up(queryRunner) {
        if (!(await hasColumn(queryRunner, "users", "avatar_corner_radius")))
            await queryRunner.query(`ALTER TABLE "users" ADD COLUMN "avatar_corner_radius" integer`);
    }
    async down(queryRunner) {
        if (await hasColumn(queryRunner, "users", "avatar_corner_radius"))
            await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "avatar_corner_radius"`);
    }
}
exports.AvatarCornerRadius1793528461307 = AvatarCornerRadius1793528461307;
//# sourceMappingURL=1793528461307-AvatarCornerRadius.js.map