"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.GlobalDiscoveryVerified1792790611843 = void 0;
class GlobalDiscoveryVerified1792790611843 {
    name = "GlobalDiscoveryVerified1792790611843";
    async up(queryRunner) {
        const existing = await queryRunner.query(`SELECT 1 FROM information_schema.columns WHERE table_schema = current_schema() AND table_name = 'guilds' AND column_name = 'global_discovery_verified'`);
        if (existing.length)
            return;
        await queryRunner.query(`ALTER TABLE "guilds" ADD COLUMN "global_discovery_verified" boolean NOT NULL DEFAULT false`);
        await queryRunner.query(`UPDATE "guilds" SET "global_discovery_verified" = true WHERE "global_discovery" AND NOT "global_discovery_hidden"`);
    }
    async down(queryRunner) {
        await queryRunner.query(`ALTER TABLE "guilds" DROP COLUMN IF EXISTS "global_discovery_verified"`);
    }
}
exports.GlobalDiscoveryVerified1792790611843 = GlobalDiscoveryVerified1792790611843;
//# sourceMappingURL=1792790611843-GlobalDiscoveryVerified.js.map