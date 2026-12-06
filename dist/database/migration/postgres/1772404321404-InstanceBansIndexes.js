"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.InstanceBansIndexes1772404321404 = void 0;
class InstanceBansIndexes1772404321404 {
    name = "InstanceBansIndexes1772404321404";
    async up(queryRunner) {
        await queryRunner.query(`CREATE INDEX instance_bans_user_id_idx ON instance_bans USING HASH (user_id);`);
        await queryRunner.query(`CREATE INDEX instance_bans_fingerprint_idx ON instance_bans USING HASH (fingerprint);`);
        await queryRunner.query(`CREATE INDEX instance_bans_ip_address_idx ON instance_bans USING HASH (ip_address);`);
        // sneaky, sneaky maintenance
        await queryRunner.query(`REINDEX (VERBOSE) TABLE instance_bans;`);
        // escape the transaction for a sec...
        await queryRunner.query(`COMMIT;`);
        await queryRunner.query(`VACUUM (FULL, ANALYZE, VERBOSE) instance_bans;`);
        await queryRunner.query(`BEGIN;`);
    }
    async down(queryRunner) {
        await queryRunner.query(`DROP INDEX instance_bans_user_id_idx;`);
        await queryRunner.query(`DROP INDEX instance_bans_fingerprint_idx;`);
        await queryRunner.query(`DROP INDEX instance_bans_ip_address_idx;`);
    }
}
exports.InstanceBansIndexes1772404321404 = InstanceBansIndexes1772404321404;
//# sourceMappingURL=1772404321404-InstanceBansIndexes.js.map