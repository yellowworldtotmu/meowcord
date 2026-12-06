"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.FederatedE2eeKeys1792520318647 = void 0;
class FederatedE2eeKeys1792520318647 {
    name = "FederatedE2eeKeys1792520318647";
    async up(queryRunner) {
        await queryRunner.query(`CREATE TABLE IF NOT EXISTS "federated_e2ee_keys" ("user_id" varchar PRIMARY KEY NOT NULL, "instance" varchar NOT NULL, "keys" text NOT NULL, "fetched_at" datetime NOT NULL)`);
        await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_federated_e2ee_keys_instance" ON "federated_e2ee_keys" ("instance")`);
    }
    async down(queryRunner) {
        await queryRunner.query(`DROP TABLE IF EXISTS "federated_e2ee_keys"`);
    }
}
exports.FederatedE2eeKeys1792520318647 = FederatedE2eeKeys1792520318647;
//# sourceMappingURL=1792520318647-FederatedE2eeKeys.js.map