import { AsyncLocalStorage } from "node:async_hooks";
import { HTTPError } from "lambert-server/HTTPError";
import { QueryRunner } from "typeorm";
import { getDatabase } from "../../database/Database";

const activeRunner = new AsyncLocalStorage<QueryRunner>();

export const runStorageTransaction = <T>(runner: QueryRunner, callback: () => Promise<T>) => activeRunner.run(runner, callback);

export const storageQuery = (sql: string, parameters: unknown[] = []) => {
    const runner = activeRunner.getStore();
    if (runner) return runner.query(sql, parameters);
    const database = getDatabase();
    if (!database) throw new HTTPError("Storage database unavailable", 503);
    return database.query(sql, parameters);
};
