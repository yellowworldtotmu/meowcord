"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.E2eeDeviceSession1791106482917 = void 0;
class E2eeDeviceSession1791106482917 {
    name = "E2eeDeviceSession1791106482917";
    async up(queryRunner) {
        await queryRunner.query(`ALTER TABLE "e2ee_devices" ADD COLUMN IF NOT EXISTS "session_id" character varying`);
        await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_e2ee_device_session_id" ON "e2ee_devices" ("session_id")`);
    }
    async down(queryRunner) {
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_e2ee_device_session_id"`);
        await queryRunner.query(`ALTER TABLE "e2ee_devices" DROP COLUMN IF EXISTS "session_id"`);
    }
}
exports.E2eeDeviceSession1791106482917 = E2eeDeviceSession1791106482917;
//# sourceMappingURL=1791106482917-E2eeDeviceSession.js.map