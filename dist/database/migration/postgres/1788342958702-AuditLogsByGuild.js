"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AuditLogsByGuild1788342958702 = void 0;
class AuditLogsByGuild1788342958702 {
    name = "AuditLogsByGuild1788342958702";
    async up(queryRunner) {
        await queryRunner.query(`ALTER TABLE "audit_logs" ADD "guild_id" character varying`);
        await queryRunner.query(`CREATE INDEX "IDX_audit_log_guild_id" ON "audit_logs"  ("guild_id") `);
        await queryRunner.query(`ALTER TABLE "audit_logs" ADD CONSTRAINT "FK_audit_log_guild_id" FOREIGN KEY ("target_id") REFERENCES "guilds"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
    }
    async down(queryRunner) {
        await queryRunner.query(`ALTER TABLE "audit_logs" DROP CONSTRAINT "FK_audit_log_guild_id"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_audit_log_guild_id"`);
        await queryRunner.query(`ALTER TABLE "audit_logs" DROP COLUMN "guild_id"`);
    }
}
exports.AuditLogsByGuild1788342958702 = AuditLogsByGuild1788342958702;
//# sourceMappingURL=1788342958702-AuditLogsByGuild.js.map