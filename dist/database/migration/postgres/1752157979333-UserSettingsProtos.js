"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.UserSettingsProtos1752157979333 = void 0;
class UserSettingsProtos1752157979333 {
    name = "UserSettingsProtos1752157979333";
    async up(queryRunner) {
        await queryRunner.query(`DROP TABLE IF EXISTS "user_settings_protos"`);
        await queryRunner.query(`CREATE TABLE "user_settings_protos" ("user_id" character varying NOT NULL, "userSettings" text, "frecencySettings" text, CONSTRAINT "PK_8ff3d1961a48b693810c9f99853" PRIMARY KEY ("user_id"))`);
        await queryRunner.query(`ALTER TABLE "user_settings_protos" ADD CONSTRAINT "FK_8ff3d1961a48b693810c9f99853" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
    }
    async down(queryRunner) {
        await queryRunner.query(`ALTER TABLE "user_settings_protos" DROP CONSTRAINT "FK_8ff3d1961a48b693810c9f99853"`);
        await queryRunner.query(`DROP TABLE "user_settings_protos"`);
    }
}
exports.UserSettingsProtos1752157979333 = UserSettingsProtos1752157979333;
//# sourceMappingURL=1752157979333-UserSettingsProtos.js.map