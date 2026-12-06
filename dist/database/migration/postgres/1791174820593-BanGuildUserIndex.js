"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.BanGuildUserIndex1791174820593 = void 0;
class BanGuildUserIndex1791174820593 {
    name = "BanGuildUserIndex1791174820593";
    async up(queryRunner) {
        await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_bans_guild_user" ON "bans" ("guild_id", "user_id")`);
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_bans_guild_id"`);
    }
    async down(queryRunner) {
        await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_bans_guild_id" ON "bans" ("guild_id")`);
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_bans_guild_user"`);
    }
}
exports.BanGuildUserIndex1791174820593 = BanGuildUserIndex1791174820593;
//# sourceMappingURL=1791174820593-BanGuildUserIndex.js.map