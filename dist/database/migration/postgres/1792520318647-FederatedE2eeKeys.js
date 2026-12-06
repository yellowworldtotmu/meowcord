"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.FederatedE2eeKeys1792520318647 = void 0;
class FederatedE2eeKeys1792520318647 {
    name = "FederatedE2eeKeys1792520318647";
    async up(queryRunner) {
        await queryRunner.query(`CREATE TABLE IF NOT EXISTS "federated_e2ee_keys" ("user_id" character varying NOT NULL, "instance" character varying NOT NULL, "keys" text NOT NULL, "fetched_at" TIMESTAMP WITH TIME ZONE NOT NULL, CONSTRAINT "PK_federated_e2ee_keys_user_id" PRIMARY KEY ("user_id"))`);
        await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_federated_e2ee_keys_instance" ON "federated_e2ee_keys" ("instance")`);
    }
    async down(queryRunner) {
        await queryRunner.query(`DROP TABLE IF EXISTS "federated_e2ee_keys"`);
    }
}
exports.FederatedE2eeKeys1792520318647 = FederatedE2eeKeys1792520318647;
//# sourceMappingURL=1792520318647-FederatedE2eeKeys.js.map