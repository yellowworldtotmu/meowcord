"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.PersistentRateLimits1791176305817 = void 0;
class PersistentRateLimits1791176305817 {
    name = "PersistentRateLimits1791176305817";
    async up(queryRunner) {
        await queryRunner.query(`TRUNCATE "rate_limits"`);
        await queryRunner.query(`ALTER TABLE "rate_limits" ALTER COLUMN "id" TYPE character varying`);
        await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_rate_limits_expires_at" ON "rate_limits" ("expires_at")`);
    }
    async down(queryRunner) {
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_rate_limits_expires_at"`);
        await queryRunner.query(`TRUNCATE "rate_limits"`);
        await queryRunner.query(`ALTER TABLE "rate_limits" ALTER COLUMN "id" TYPE int8 USING "id"::int8`);
    }
}
exports.PersistentRateLimits1791176305817 = PersistentRateLimits1791176305817;
//# sourceMappingURL=1791176305817-PersistentRateLimits.js.map