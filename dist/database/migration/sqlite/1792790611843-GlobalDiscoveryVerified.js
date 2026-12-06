"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.GlobalDiscoveryVerified1792790611843 = void 0;
class GlobalDiscoveryVerified1792790611843 {
    name = "GlobalDiscoveryVerified1792790611843";
    async up(queryRunner) {
        const columns = await queryRunner.query(`PRAGMA table_info("guilds")`);
        if (columns.some((column) => column.name === "global_discovery_verified"))
            return;
        await queryRunner.query(`ALTER TABLE "guilds" ADD COLUMN "global_discovery_verified" boolean NOT NULL DEFAULT (0)`);
        await queryRunner.query(`UPDATE "guilds" SET "global_discovery_verified" = 1 WHERE "global_discovery" = 1 AND "global_discovery_hidden" = 0`);
    }
    async down(queryRunner) {
        const columns = await queryRunner.query(`PRAGMA table_info("guilds")`);
        if (columns.some((column) => column.name === "global_discovery_verified"))
            await queryRunner.query(`ALTER TABLE "guilds" DROP COLUMN "global_discovery_verified"`);
    }
}
exports.GlobalDiscoveryVerified1792790611843 = GlobalDiscoveryVerified1792790611843;
//# sourceMappingURL=1792790611843-GlobalDiscoveryVerified.js.map