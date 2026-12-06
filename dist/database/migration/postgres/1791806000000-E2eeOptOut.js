"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.E2eeOptOut1791806000000 = void 0;
class E2eeOptOut1791806000000 {
    name = "E2eeOptOut1791806000000";
    async up(queryRunner) {
        await queryRunner.query(`ALTER TABLE "channels" ADD "e2ee_disabled_at" TIMESTAMP WITH TIME ZONE`);
    }
    async down(queryRunner) {
        await queryRunner.query(`ALTER TABLE "channels" DROP COLUMN "e2ee_disabled_at"`);
    }
}
exports.E2eeOptOut1791806000000 = E2eeOptOut1791806000000;
//# sourceMappingURL=1791806000000-E2eeOptOut.js.map