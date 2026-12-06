"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ReconcileTypeormModels1783086517091 = void 0;
class ReconcileTypeormModels1783086517091 {
    name = "ReconcileTypeormModels1783086517091";
    async up(queryRunner) {
        await queryRunner.query(`ALTER TABLE "application_commands" ALTER COLUMN "version" SET DEFAULT 0`);
    }
    async down(queryRunner) {
        await queryRunner.query(`ALTER TABLE "application_commands" ALTER COLUMN "version" SET DEFAULT (0)`);
    }
}
exports.ReconcileTypeormModels1783086517091 = ReconcileTypeormModels1783086517091;
//# sourceMappingURL=1783086517091-ReconcileTypeormModels.js.map