"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.UserGlobalNameProfileCollectibles1790933976000 = void 0;
class UserGlobalNameProfileCollectibles1790933976000 {
    name = "UserGlobalNameProfileCollectibles1790933976000";
    async up(queryRunner) {
        await queryRunner.query(`ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "global_name" character varying`);
        await queryRunner.query(`ALTER TABLE "users" ADD "profile_collectibles" jsonb`);
        await queryRunner.query(`ALTER TABLE "members" ADD "profile_collectibles" jsonb`);
        await queryRunner.query(`ALTER TABLE "users" ADD "recent_avatars" jsonb`);
    }
    async down(queryRunner) {
        await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "recent_avatars"`);
        await queryRunner.query(`ALTER TABLE "members" DROP COLUMN "profile_collectibles"`);
        await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "profile_collectibles"`);
        await queryRunner.query(`ALTER TABLE "users" DROP COLUMN IF EXISTS "global_name"`);
    }
}
exports.UserGlobalNameProfileCollectibles1790933976000 = UserGlobalNameProfileCollectibles1790933976000;
//# sourceMappingURL=1790933976000-UserGlobalNameProfileCollectibles.js.map