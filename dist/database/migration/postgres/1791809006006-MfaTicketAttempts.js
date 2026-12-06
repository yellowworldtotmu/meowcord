"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.MfaTicketAttempts1791809006006 = void 0;
class MfaTicketAttempts1791809006006 {
    name = "MfaTicketAttempts1791809006006";
    async up(queryRunner) {
        await queryRunner.query(`CREATE TABLE IF NOT EXISTS "mfa_ticket_attempts" (
            "ticket_hash" varchar(64) PRIMARY KEY,
            "attempts" integer NOT NULL CHECK ("attempts" BETWEEN 1 AND 5),
            "consumed" boolean NOT NULL DEFAULT false,
            "expires_at" timestamptz NOT NULL
        )`);
        await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_mfa_ticket_attempts_expiry" ON "mfa_ticket_attempts" ("expires_at")`);
    }
    async down(queryRunner) {
        await queryRunner.query(`DROP TABLE IF EXISTS "mfa_ticket_attempts"`);
    }
}
exports.MfaTicketAttempts1791809006006 = MfaTicketAttempts1791809006006;
//# sourceMappingURL=1791809006006-MfaTicketAttempts.js.map