import type { MigrationInterface, QueryRunner } from "typeorm";

export class StorageObjects1793600000000 implements MigrationInterface {
    name = "StorageObjects1793600000000";

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE IF NOT EXISTS "storage_objects" (
            "path" varchar(2048) NOT NULL PRIMARY KEY,
            "size" bigint NOT NULL,
            "data" blob NOT NULL,
            "created_at" bigint NOT NULL
        )`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP TABLE IF EXISTS "storage_objects"`);
    }
}
