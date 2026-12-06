"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.JobLeases1793412873561 = void 0;
class JobLeases1793412873561 {
    name = "JobLeases1793412873561";
    async up(queryRunner) {
        await queryRunner.query(`CREATE TABLE IF NOT EXISTS "job_leases" ("name" varchar(255) PRIMARY KEY NOT NULL, "holder" varchar(64) NOT NULL, "expires_at" bigint NOT NULL)`);
    }
    async down(queryRunner) {
        await queryRunner.query(`DROP TABLE IF EXISTS "job_leases"`);
    }
}
exports.JobLeases1793412873561 = JobLeases1793412873561;
//# sourceMappingURL=1793412873561-JobLeases.js.map