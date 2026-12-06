"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.GuildDiscoveryHoisting1770748070808 = void 0;
class GuildDiscoveryHoisting1770748070808 {
    name = "GuildDiscoveryHoisting1770748070808";
    async up(queryRunner) {
        await queryRunner.query(`ALTER TABLE "guilds" ADD "discovery_weight" integer NOT NULL DEFAULT 0`);
        await queryRunner.query(`ALTER TABLE "guilds" ADD "discovery_excluded" boolean NOT NULL DEFAULT FALSE`);
    }
    async down(queryRunner) {
        await queryRunner.query(`ALTER TABLE "guilds" DROP COLUMN "discovery_excluded"`);
        await queryRunner.query(`ALTER TABLE "guilds" DROP COLUMN "discovery_weight"`);
    }
}
exports.GuildDiscoveryHoisting1770748070808 = GuildDiscoveryHoisting1770748070808;
//# sourceMappingURL=1770748070808-GuildDiscoveryHoisting.js.map