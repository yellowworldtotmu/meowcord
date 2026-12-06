"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.StaleGuildTags1793028561947 = void 0;
class StaleGuildTags1793028561947 {
    name = "StaleGuildTags1793028561947";
    async up(queryRunner) {
        const [{ data_type }] = await queryRunner.query(`SELECT data_type FROM information_schema.columns WHERE table_name = 'users' AND column_name = 'primary_guild'`);
        await queryRunner.query(`UPDATE users SET primary_guild = CAST('{"identity_guild_id":null,"identity_enabled":false,"tag":null,"badge":null}' AS ${data_type}) WHERE primary_guild::jsonb ->> 'identity_guild_id' IS NOT NULL AND NOT EXISTS (SELECT 1 FROM members m WHERE m.id = users.id AND m.guild_id::text = users.primary_guild::jsonb ->> 'identity_guild_id')`);
    }
    async down() { }
}
exports.StaleGuildTags1793028561947 = StaleGuildTags1793028561947;
//# sourceMappingURL=1793028561947-StaleGuildTags.js.map