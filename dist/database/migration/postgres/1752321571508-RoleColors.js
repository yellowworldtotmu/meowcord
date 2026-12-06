"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.RoleColors1752321571508 = void 0;
class RoleColors1752321571508 {
    name = "RoleColors1752321571508";
    async up(queryRunner) {
        await queryRunner.query(`ALTER TABLE "roles" ADD "colors" text`);
        await queryRunner.query(`UPDATE "roles" SET "colors" = jsonb_build_object('primary_color', "color") WHERE "colors" IS NULL`);
        await queryRunner.query(`ALTER TABLE "roles" ALTER COLUMN "colors" SET NOT NULL`);
    }
    async down(queryRunner) {
        await queryRunner.query(`ALTER TABLE "roles" DROP COLUMN "colors"`);
    }
}
exports.RoleColors1752321571508 = RoleColors1752321571508;
//# sourceMappingURL=1752321571508-RoleColors.js.map