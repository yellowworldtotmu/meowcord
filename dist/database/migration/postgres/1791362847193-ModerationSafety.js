"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ModerationSafety1791362847193 = void 0;
class ModerationSafety1791362847193 {
    name = "ModerationSafety1791362847193";
    async up(queryRunner) {
        await queryRunner.query(`ALTER TABLE "guilds" ADD COLUMN IF NOT EXISTS "safety_alerts_channel_id" bigint`);
        await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_automod_rules_guild_id" ON "automod_rules" ("guild_id")`);
    }
    async down(queryRunner) {
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_automod_rules_guild_id"`);
        await queryRunner.query(`ALTER TABLE "guilds" DROP COLUMN IF EXISTS "safety_alerts_channel_id"`);
    }
}
exports.ModerationSafety1791362847193 = ModerationSafety1791362847193;
//# sourceMappingURL=1791362847193-ModerationSafety.js.map