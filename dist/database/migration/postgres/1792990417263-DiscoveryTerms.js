"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.DiscoveryTerms1792990417263 = void 0;
class DiscoveryTerms1792990417263 {
    name = "DiscoveryTerms1792990417263";
    async up(queryRunner) {
        await queryRunner.query(`CREATE TABLE IF NOT EXISTS "discovery_terms" ("term" character varying(100) COLLATE "C" NOT NULL, "guild_id" bigint NOT NULL, "weight" smallint NOT NULL, CONSTRAINT "PK_discovery_terms" PRIMARY KEY ("term", "guild_id"), CONSTRAINT "FK_discovery_terms_guild_id" FOREIGN KEY ("guild_id") REFERENCES "guilds"("id") ON DELETE CASCADE)`);
        await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_discovery_terms_guild_id" ON "discovery_terms" ("guild_id")`);
        await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_guilds_primary_category_id" ON "guilds" ("primary_category_id") WHERE "primary_category_id" IS NOT NULL`);
    }
    async down(queryRunner) {
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_guilds_primary_category_id"`);
        await queryRunner.query(`DROP TABLE IF EXISTS "discovery_terms"`);
    }
}
exports.DiscoveryTerms1792990417263 = DiscoveryTerms1792990417263;
//# sourceMappingURL=1792990417263-DiscoveryTerms.js.map