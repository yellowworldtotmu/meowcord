"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.GuildTheme1793051492813 = void 0;
class GuildTheme1793051492813 {
    name = "GuildTheme1793051492813";
    async up(queryRunner) {
        await queryRunner.query(`ALTER TABLE "guilds" ADD COLUMN IF NOT EXISTS "theme" jsonb`);
    }
    async down(queryRunner) {
        await queryRunner.query(`ALTER TABLE "guilds" DROP COLUMN IF EXISTS "theme"`);
    }
}
exports.GuildTheme1793051492813 = GuildTheme1793051492813;
//# sourceMappingURL=1793051492813-GuildTheme.js.map