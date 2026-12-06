"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AccountIps1792004815273 = void 0;
class AccountIps1792004815273 {
    name = "AccountIps1792004815273";
    async up(queryRunner) {
        await queryRunner.query(`ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "registration_ip" character varying`);
        await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_users_registration_ip" ON "users" ("registration_ip")`);
        await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_sessions_last_seen_ip" ON "sessions" ("last_seen_ip")`);
    }
    async down(queryRunner) {
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_sessions_last_seen_ip"`);
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_users_registration_ip"`);
        await queryRunner.query(`ALTER TABLE "users" DROP COLUMN IF EXISTS "registration_ip"`);
    }
}
exports.AccountIps1792004815273 = AccountIps1792004815273;
//# sourceMappingURL=1792004815273-AccountIps.js.map