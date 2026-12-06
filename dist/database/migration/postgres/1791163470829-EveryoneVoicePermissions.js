"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.EveryoneVoicePermissions1791163470829 = void 0;
class EveryoneVoicePermissions1791163470829 {
    name = "EveryoneVoicePermissions1791163470829";
    async up(queryRunner) {
        await queryRunner.query(`UPDATE "roles" SET "permissions" = ("permissions"::bigint | 2248471214030848)::text WHERE "id" = "guild_id" AND (CASE WHEN "permissions" ~ '^[0-9]{1,18}$' THEN ("permissions"::bigint & 140737488355328) = 0 ELSE false END)`);
    }
    async down() { }
}
exports.EveryoneVoicePermissions1791163470829 = EveryoneVoicePermissions1791163470829;
//# sourceMappingURL=1791163470829-EveryoneVoicePermissions.js.map