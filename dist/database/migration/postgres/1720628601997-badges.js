"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Badges1720628601997 = void 0;
class Badges1720628601997 {
    name = "Badges1720628601997";
    async up(queryRunner) {
        await queryRunner.query(`CREATE TABLE "badges" ("id" character varying NOT NULL, "description" character varying NOT NULL, "icon" character varying NOT NULL, "link" character varying, CONSTRAINT "PK_8a651318b8de577e8e217676466" PRIMARY KEY ("id"))`);
        await queryRunner.query(`ALTER TABLE "users" ADD "badge_ids" text`);
    }
    async down(queryRunner) {
        await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "badge_ids"`);
        await queryRunner.query(`DROP TABLE "badges"`);
    }
}
exports.Badges1720628601997 = Badges1720628601997;
//# sourceMappingURL=1720628601997-badges.js.map