"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.sqlJsonText = exports.sqlReturning = exports.sqlDayString = exports.sqlGreatest = exports.sqlArrayAggregate = exports.sqlForUpdate = exports.sqlArrayLength = exports.sqlLike = exports.sqlArrayRemove = exports.sqlArrayIncludes = exports.sqlNow = exports.isSqlite = void 0;
exports.databaseBackend = databaseBackend;
exports.sqlitePath = sqlitePath;
exports.lockTransaction = lockTransaction;
exports.sqlZipArrays = sqlZipArrays;
function databaseBackend() {
    const scheme = process.env.DATABASE?.split(":", 1)[0] ?? "postgres";
    if (scheme === "sqlite")
        return "sqlite";
    if (scheme === "postgres" || scheme === "postgresql")
        return "postgres";
    throw new Error(`Unsupported database backend '${scheme}'. Use postgres: or sqlite:.`);
}
function sqlitePath(connection) {
    if (!connection.startsWith("sqlite:"))
        throw new Error("SQLite connection strings must start with sqlite:");
    const filename = connection.slice(7);
    if (!filename || (filename.startsWith("//") && !filename.startsWith("///")))
        throw new Error("Use sqlite:db/meowcord.sqlite or sqlite:/absolute/path/meowcord.sqlite");
    return filename.startsWith("///") ? filename.slice(2) : filename;
}
const isSqlite = () => databaseBackend() === "sqlite";
exports.isSqlite = isSqlite;
const sqlNow = () => ((0, exports.isSqlite)() ? "strftime('%Y-%m-%d %H:%M:%f', 'now')" : "now()");
exports.sqlNow = sqlNow;
const sqlArrayIncludes = (value, array) => (0, exports.isSqlite)() ? `CAST(${value} AS text) IN (SELECT CAST(value AS text) FROM json_each(${array}))` : `${value} = ANY(${array})`;
exports.sqlArrayIncludes = sqlArrayIncludes;
const sqlArrayRemove = (array, value) => (0, exports.isSqlite)() ? `(SELECT json_group_array(value) FROM json_each(${array}) WHERE CAST(value AS text) IS DISTINCT FROM CAST(${value} AS text))` : `array_remove(${array}, ${value})`;
exports.sqlArrayRemove = sqlArrayRemove;
const sqlLike = (value, pattern) => ((0, exports.isSqlite)() ? `${value} LIKE ${pattern} ESCAPE '\\'` : `${value} ILIKE ${pattern}`);
exports.sqlLike = sqlLike;
const sqlArrayLength = (value) => `${(0, exports.isSqlite)() ? "json_array_length" : "jsonb_array_length"}(${value})`;
exports.sqlArrayLength = sqlArrayLength;
async function lockTransaction(manager, key) {
    if (!(0, exports.isSqlite)())
        await manager.query("SELECT pg_advisory_xact_lock(hashtextextended($1, 0))", [key]);
}
const sqlForUpdate = (skipLocked = false) => ((0, exports.isSqlite)() ? "" : `FOR UPDATE${skipLocked ? " SKIP LOCKED" : ""}`);
exports.sqlForUpdate = sqlForUpdate;
const sqlArrayAggregate = (value, filter) => (0, exports.isSqlite)() ? `json_group_array(${value})${filter ? ` FILTER (WHERE ${filter})` : ""}` : `COALESCE(array_agg(${value})${filter ? ` FILTER (WHERE ${filter})` : ""}, '{}')`;
exports.sqlArrayAggregate = sqlArrayAggregate;
const sqlGreatest = (...values) => `${(0, exports.isSqlite)() ? "MAX" : "GREATEST"}(${values.join(", ")})`;
exports.sqlGreatest = sqlGreatest;
const sqlDayString = (value) => ((0, exports.isSqlite)() ? `DATE(${value})` : `to_char(${value}, 'YYYY-MM-DD')`);
exports.sqlDayString = sqlDayString;
function sqlZipArrays(columns) {
    if (!(0, exports.isSqlite)())
        return `unnest(${columns.map(({ parameter, type }) => `${parameter}::${type}[]`).join(", ")}) AS t(${columns.map(({ name }) => `"${name}"`).join(", ")})`;
    return `(SELECT ${columns.map(({ name, type }, index) => `${type === "bigint" ? `CAST(a${index}.value AS bigint)` : `a${index}.value`} AS "${name}"`).join(", ")}
        FROM json_each(${columns[0].parameter}) a0 ${columns
        .slice(1)
        .map(({ parameter }, index) => `JOIN json_each(${parameter}) a${index + 1} ON a${index + 1}.key = a0.key`)
        .join(" ")}) AS t`;
}
const sqlReturning = (statement) => ((0, exports.isSqlite)() ? statement : `WITH returned AS (${statement}) SELECT * FROM returned`);
exports.sqlReturning = sqlReturning;
const sqlJsonText = (column, key) => ((0, exports.isSqlite)() ? `json_extract(${column}, '$.${key}')` : `(${column}->>'${key}')`);
exports.sqlJsonText = sqlJsonText;
//# sourceMappingURL=Sql.js.map