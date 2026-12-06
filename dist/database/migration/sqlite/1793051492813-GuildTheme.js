"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.GuildTheme1793051492813 = void 0;
const hasColumn = async (queryRunner, table, name) => {
    const rows = await queryRunner.query(`PRAGMA table_info("${table}")`);
    return rows.some((row) => row.name === name);
};
class GuildTheme1793051492813 {
    name = "GuildTheme1793051492813";
    async up(queryRunner) {
        if (!(await hasColumn(queryRunner, "guilds", "theme")))
            await queryRunner.query(`ALTER TABLE "guilds" ADD COLUMN "theme" text`);
    }
    async down(queryRunner) {
        if (await hasColumn(queryRunner, "guilds", "theme"))
            await queryRunner.query(`ALTER TABLE "guilds" DROP COLUMN "theme"`);
    }
}
exports.GuildTheme1793051492813 = GuildTheme1793051492813;
//# sourceMappingURL=1793051492813-GuildTheme.js.map