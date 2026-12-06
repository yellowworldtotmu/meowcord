"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.E2eeRecovery1791804000000 = void 0;
class E2eeRecovery1791804000000 {
    name = "E2eeRecovery1791804000000";
    async up(queryRunner) {
        await queryRunner.query(`CREATE TABLE IF NOT EXISTS "e2ee_recovery" (
            "user_id" bigint PRIMARY KEY,
            "identity_key" varchar NOT NULL,
            "backup_public_key" varchar NOT NULL,
            "backup_version" integer NOT NULL,
            "encrypted_secret" varchar NOT NULL,
            "updated_at" timestamp with time zone NOT NULL,
            CONSTRAINT "FK_e2ee_recovery_user_id" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE
        )`);
    }
    async down(queryRunner) {
        await queryRunner.query(`DROP TABLE IF EXISTS "e2ee_recovery"`);
    }
}
exports.E2eeRecovery1791804000000 = E2eeRecovery1791804000000;
//# sourceMappingURL=1791804000000-E2eeRecovery.js.map