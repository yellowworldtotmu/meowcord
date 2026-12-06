"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.StorageCacheEviction1792871538294 = void 0;
class StorageCacheEviction1792871538294 {
    name = "StorageCacheEviction1792871538294";
    async up(queryRunner) {
        await queryRunner.query(`ALTER TABLE storage_runtime_objects ADD COLUMN IF NOT EXISTS last_used_at bigint NOT NULL DEFAULT 0`);
        await queryRunner.query(`UPDATE storage_runtime_objects SET last_used_at=CAST(EXTRACT(EPOCH FROM now())*1000 AS bigint) WHERE last_used_at=0`);
        await queryRunner.query(`CREATE INDEX IF NOT EXISTS storage_runtime_cache_lru ON storage_runtime_objects(namespace,category,last_used_at)`);
        await queryRunner.query(`CREATE TABLE IF NOT EXISTS storage_cache_evictions (namespace varchar(128) PRIMARY KEY, objects bigint NOT NULL DEFAULT 0, bytes bigint NOT NULL DEFAULT 0, last_evicted_at bigint)`);
    }
    async down(queryRunner) {
        await queryRunner.query(`DROP TABLE IF EXISTS storage_cache_evictions`);
        await queryRunner.query(`DROP INDEX IF EXISTS storage_runtime_cache_lru`);
        await queryRunner.query(`ALTER TABLE storage_runtime_objects DROP COLUMN IF EXISTS last_used_at`);
    }
}
exports.StorageCacheEviction1792871538294 = StorageCacheEviction1792871538294;
//# sourceMappingURL=1792871538294-StorageCacheEviction.js.map