import "reflect-metadata";
import { DataSource, SelectQueryBuilder, type DataSourceOptions, type EntityTarget, type ObjectLiteral, type QueryRunner } from "typeorm";
export declare class SqliteDataSource extends DataSource {
    private pending;
    constructor(options: Omit<Extract<DataSourceOptions, {
        type: "better-sqlite3";
    }>, "type" | "driver">);
    acquire(): Promise<() => void>;
    createQueryBuilder<Entity extends ObjectLiteral>(entityClass: EntityTarget<Entity>, alias: string, queryRunner?: QueryRunner): SelectQueryBuilder<Entity>;
    createQueryBuilder(queryRunner?: QueryRunner): SelectQueryBuilder<ObjectLiteral>;
    protected buildMetadatas(): Promise<void>;
}
//# sourceMappingURL=SqliteDataSource.d.ts.map