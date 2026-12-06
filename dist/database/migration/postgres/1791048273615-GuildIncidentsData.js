"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.GuildIncidentsData1791048273615 = void 0;
class GuildIncidentsData1791048273615 {
    name = "GuildIncidentsData1791048273615";
    async up(queryRunner) {
        await queryRunner.query(`ALTER TABLE "guilds" ADD "incidents_data" jsonb`);
    }
    async down(queryRunner) {
        await queryRunner.query(`ALTER TABLE "guilds" DROP COLUMN "incidents_data"`);
    }
}
exports.GuildIncidentsData1791048273615 = GuildIncidentsData1791048273615;
//# sourceMappingURL=1791048273615-GuildIncidentsData.js.map