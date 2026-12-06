"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ApplicationIntegrationTypesConfig1791176428351 = void 0;
class ApplicationIntegrationTypesConfig1791176428351 {
    name = "ApplicationIntegrationTypesConfig1791176428351";
    async up(queryRunner) {
        await queryRunner.query(`ALTER TABLE "applications" ADD COLUMN IF NOT EXISTS "integration_types_config" jsonb`);
    }
    async down(queryRunner) {
        await queryRunner.query(`ALTER TABLE "applications" DROP COLUMN IF EXISTS "integration_types_config"`);
    }
}
exports.ApplicationIntegrationTypesConfig1791176428351 = ApplicationIntegrationTypesConfig1791176428351;
//# sourceMappingURL=1791176428351-ApplicationIntegrationTypesConfig.js.map