"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.BuiltinStorePackCustomization1791662738491 = void 0;
class BuiltinStorePackCustomization1791662738491 {
    name = "BuiltinStorePackCustomization1791662738491";
    async up(queryRunner) {
        await queryRunner.query(`ALTER TABLE "store_hidden_packs" ADD COLUMN IF NOT EXISTS "hidden" boolean NOT NULL DEFAULT true`);
        await queryRunner.query(`ALTER TABLE "store_hidden_packs" ADD COLUMN IF NOT EXISTS "customization" jsonb NOT NULL DEFAULT '{}'::jsonb`);
    }
    async down(queryRunner) {
        await queryRunner.query(`DO $$ BEGIN IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = current_schema() AND table_name = 'store_hidden_packs' AND column_name = 'hidden') THEN DELETE FROM "store_hidden_packs" WHERE "hidden" = false; END IF; END $$`);
        await queryRunner.query(`ALTER TABLE "store_hidden_packs" DROP COLUMN IF EXISTS "customization"`);
        await queryRunner.query(`ALTER TABLE "store_hidden_packs" DROP COLUMN IF EXISTS "hidden"`);
    }
}
exports.BuiltinStorePackCustomization1791662738491 = BuiltinStorePackCustomization1791662738491;
//# sourceMappingURL=1791662738491-BuiltinStorePackCustomization.js.map