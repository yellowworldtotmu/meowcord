"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.DefaultActivitiesToEmptyArray1763630755675 = void 0;
class DefaultActivitiesToEmptyArray1763630755675 {
    name = "DefaultActivitiesToEmptyArray1763630755675";
    async up(queryRunner) {
        await queryRunner.query(`ALTER TABLE "sessions" ALTER COLUMN "activities" SET NOT NULL`);
        await queryRunner.query(`ALTER TABLE "sessions" ALTER COLUMN "activities" SET DEFAULT '[]'`);
    }
    async down(queryRunner) {
        await queryRunner.query(`ALTER TABLE "sessions" ALTER COLUMN "activities" DROP DEFAULT`);
        await queryRunner.query(`ALTER TABLE "sessions" ALTER COLUMN "activities" DROP NOT NULL`);
    }
}
exports.DefaultActivitiesToEmptyArray1763630755675 = DefaultActivitiesToEmptyArray1763630755675;
//# sourceMappingURL=1763630755675-default-activities-to-empty-array.js.map