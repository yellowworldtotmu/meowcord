"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.BackfillSystemChannel1790950000000 = void 0;
class BackfillSystemChannel1790950000000 {
    name = "BackfillSystemChannel1790950000000";
    async up(queryRunner) {
        await queryRunner.query(`UPDATE "guilds" g SET "system_channel_id" = (SELECT c."id" FROM "channels" c WHERE c."guild_id" = g."id" AND c."type" = 0 ORDER BY array_position(g."channel_ordering", c."id"::int8) NULLS LAST, c."id" LIMIT 1) WHERE g."system_channel_id" IS NULL`);
    }
    async down() { }
}
exports.BackfillSystemChannel1790950000000 = BackfillSystemChannel1790950000000;
//# sourceMappingURL=1790950000000-BackfillSystemChannel.js.map