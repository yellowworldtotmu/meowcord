"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.UserGlobalName1790937577000 = void 0;
class UserGlobalName1790937577000 {
    name = "UserGlobalName1790937577000";
    async up(queryRunner) {
        await queryRunner.query(`ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "global_name" character varying`);
    }
    async down(queryRunner) {
        await queryRunner.query(`ALTER TABLE "users" DROP COLUMN IF EXISTS "global_name"`);
    }
}
exports.UserGlobalName1790937577000 = UserGlobalName1790937577000;
//# sourceMappingURL=1790937577000-UserGlobalName.js.map