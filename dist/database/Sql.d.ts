import type { EntityManager } from "typeorm";
export declare function databaseBackend(): "postgres" | "sqlite";
export declare function sqlitePath(connection: string): string;
export declare const isSqlite: () => boolean;
export declare const sqlNow: () => "now()" | "strftime('%Y-%m-%d %H:%M:%f', 'now')";
export declare const sqlArrayIncludes: (value: string, array: string) => string;
export declare const sqlArrayRemove: (array: string, value: string) => string;
export declare const sqlLike: (value: string, pattern: string) => string;
export declare const sqlArrayLength: (value: string) => string;
export declare function lockTransaction(manager: EntityManager, key: string): Promise<void>;
export declare const sqlForUpdate: (skipLocked?: boolean) => string;
export declare const sqlArrayAggregate: (value: string, filter?: string) => string;
export declare const sqlGreatest: (...values: string[]) => string;
export declare const sqlDayString: (value: string) => string;
export declare function sqlZipArrays(columns: {
    parameter: string;
    type: string;
    name: string;
}[]): string;
export declare const sqlReturning: (statement: string) => string;
export declare const sqlJsonText: (column: string, key: string) => string;
//# sourceMappingURL=Sql.d.ts.map