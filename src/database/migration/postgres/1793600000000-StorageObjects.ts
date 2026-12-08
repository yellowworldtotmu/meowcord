import type { MigrationInterface, QueryRunner } from "typeorm";

export class StorageObjects1793600000000 implements MigrationInterface {
    name = "StorageObjects1793600000000";

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE IF NOT EXISTS "storage_objects" (
            "path" character varying(2048) NOT NULL,
            "size" bigint NOT NULL,
            "data" bytea NOT NULL,
            "created_at" bigint NOT NULL,
            CONSTRAINT "PK_storage_objects_path" PRIMARY KEY ("path")
        )`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP TABLE IF EXISTS "storage_objects"`);
    }
}
