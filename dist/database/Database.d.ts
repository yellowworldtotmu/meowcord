import { DataSource } from "typeorm";
export declare let dbConnection: DataSource | undefined;
export declare const DatabaseType: "postgres" | "sqlite";
export declare const DataSourceOptions: DataSource;
export declare function getDatabase(): DataSource | null;
export declare function initDatabase(): Promise<DataSource>;
export declare function closeDatabase(): Promise<void>;
//# sourceMappingURL=Database.d.ts.map