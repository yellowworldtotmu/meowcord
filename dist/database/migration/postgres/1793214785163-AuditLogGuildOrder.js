"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AuditLogGuildOrder1793214785163 = void 0;
class AuditLogGuildOrder1793214785163 {
    name = "AuditLogGuildOrder1793214785163";
    async up(queryRunner) {
        await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_audit_logs_guild_id_id" ON "audit_logs" ("guild_id", "id")`);
        await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_audit_logs_guild_id_action_type_id" ON "audit_logs" ("guild_id", "action_type", "id")`);
    }
    async down(queryRunner) {
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_audit_logs_guild_id_action_type_id"`);
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_audit_logs_guild_id_id"`);
    }
}
exports.AuditLogGuildOrder1793214785163 = AuditLogGuildOrder1793214785163;
//# sourceMappingURL=1793214785163-AuditLogGuildOrder.js.map