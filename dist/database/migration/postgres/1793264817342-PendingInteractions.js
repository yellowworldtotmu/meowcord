"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.PendingInteractions1793264817342 = void 0;
class PendingInteractions1793264817342 {
    name = "PendingInteractions1793264817342";
    async up(queryRunner) {
        await queryRunner.query(`CREATE TABLE IF NOT EXISTS "pending_interactions" ("id" varchar PRIMARY KEY NOT NULL, "token" varchar NOT NULL, "application_id" varchar NOT NULL, "acknowledged" boolean NOT NULL DEFAULT false, "interaction_state" text NOT NULL, "expires_at" TIMESTAMP NOT NULL)`);
        await queryRunner.query(`CREATE UNIQUE INDEX IF NOT EXISTS "UQ_pending_interactions_token" ON "pending_interactions" ("token")`);
        await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_pending_interactions_expires_at" ON "pending_interactions" ("expires_at")`);
    }
    async down(queryRunner) {
        await queryRunner.query(`DROP TABLE IF EXISTS "pending_interactions"`);
    }
}
exports.PendingInteractions1793264817342 = PendingInteractions1793264817342;
//# sourceMappingURL=1793264817342-PendingInteractions.js.map