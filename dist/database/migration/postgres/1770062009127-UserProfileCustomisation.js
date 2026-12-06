"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.UserProfileCustomisation1770062009127 = void 0;
class UserProfileCustomisation1770062009127 {
    name = "UserProfileCustomisation1770062009127";
    async up(queryRunner) {
        await queryRunner.query(`ALTER TABLE "users" ADD "avatar_decoration_data" text`);
        await queryRunner.query(`ALTER TABLE "users" ADD "display_name_styles" text`);
        await queryRunner.query(`ALTER TABLE "users" ADD "collectibles" text`);
        await queryRunner.query(`ALTER TABLE "users" ADD "primary_guild" text`);
    }
    async down(queryRunner) {
        await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "primary_guild"`);
        await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "collectibles"`);
        await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "display_name_styles"`);
        await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "avatar_decoration_data"`);
    }
}
exports.UserProfileCustomisation1770062009127 = UserProfileCustomisation1770062009127;
//# sourceMappingURL=1770062009127-UserProfileCustomisation.js.map