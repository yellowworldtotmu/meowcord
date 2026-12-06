"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.StaleGuildTags1793028561947 = void 0;
class StaleGuildTags1793028561947 {
    name = "StaleGuildTags1793028561947";
    async up(queryRunner) {
        await queryRunner.query(`UPDATE "users" SET "primary_guild" = '{"identity_guild_id":null,"identity_enabled":false,"tag":null,"badge":null}' WHERE json_valid("primary_guild") AND json_extract("primary_guild", '$.identity_guild_id') IS NOT NULL AND NOT EXISTS (SELECT 1 FROM "members" "m" WHERE "m"."id" = "users"."id" AND CAST("m"."guild_id" AS TEXT) = CAST(json_extract("users"."primary_guild", '$.identity_guild_id') AS TEXT))`);
    }
    async down() { }
}
exports.StaleGuildTags1793028561947 = StaleGuildTags1793028561947;
//# sourceMappingURL=1793028561947-StaleGuildTags.js.map