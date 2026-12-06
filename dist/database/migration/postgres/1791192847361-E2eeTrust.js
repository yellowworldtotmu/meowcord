"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.E2eeTrust1791192847361 = void 0;
class E2eeTrust1791192847361 {
    name = "E2eeTrust1791192847361";
    async up(queryRunner) {
        await queryRunner.query(`ALTER TABLE "e2ee_key_backups" ADD COLUMN IF NOT EXISTS "trust" character varying`);
        await queryRunner.query(`ALTER TABLE "e2ee_key_backups" ADD COLUMN IF NOT EXISTS "trust_version" integer NOT NULL DEFAULT 0`);
    }
    async down(queryRunner) {
        await queryRunner.query(`ALTER TABLE "e2ee_key_backups" DROP COLUMN IF EXISTS "trust_version"`);
        await queryRunner.query(`ALTER TABLE "e2ee_key_backups" DROP COLUMN IF EXISTS "trust"`);
    }
}
exports.E2eeTrust1791192847361 = E2eeTrust1791192847361;
//# sourceMappingURL=1791192847361-E2eeTrust.js.map