"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AccountIps1792004815273 = void 0;
const hasColumn = async (queryRunner, table, name) => {
    const rows = await queryRunner.query(`PRAGMA table_info("${table}")`);
    return rows.some((row) => row.name === name);
};
class AccountIps1792004815273 {
    name = "AccountIps1792004815273";
    async up(queryRunner) {
        if (!(await hasColumn(queryRunner, "users", "registration_ip")))
            await queryRunner.query(`ALTER TABLE "users" ADD COLUMN "registration_ip" varchar`);
        await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_users_registration_ip" ON "users" ("registration_ip")`);
        await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_sessions_last_seen_ip" ON "sessions" ("last_seen_ip")`);
    }
    async down(queryRunner) {
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_sessions_last_seen_ip"`);
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_users_registration_ip"`);
        if (await hasColumn(queryRunner, "users", "registration_ip"))
            await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "registration_ip"`);
    }
}
exports.AccountIps1792004815273 = AccountIps1792004815273;
//# sourceMappingURL=1792004815273-AccountIps.js.map