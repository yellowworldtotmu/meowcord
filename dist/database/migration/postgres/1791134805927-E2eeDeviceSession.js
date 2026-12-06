"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.E2eeDeviceSession1791134805927 = void 0;
class E2eeDeviceSession1791134805927 {
    name = "E2eeDeviceSession1791134805927";
    async up(queryRunner) {
        await queryRunner.query(`ALTER TABLE "e2ee_devices" ADD COLUMN IF NOT EXISTS "session_id" character varying`);
    }
    async down(queryRunner) {
        await queryRunner.query(`ALTER TABLE "e2ee_devices" DROP COLUMN IF EXISTS "session_id"`);
    }
}
exports.E2eeDeviceSession1791134805927 = E2eeDeviceSession1791134805927;
//# sourceMappingURL=1791134805927-E2eeDeviceSession.js.map