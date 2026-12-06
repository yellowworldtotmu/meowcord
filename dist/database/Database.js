"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.DataSourceOptions = exports.DatabaseType = exports.dbConnection = void 0;
exports.getDatabase = getDatabase;
exports.initDatabase = initDatabase;
exports.closeDatabase = closeDatabase;
const tslib_1 = require("tslib");
const node_path_1 = tslib_1.__importDefault(require("node:path"));
const node_fs_1 = tslib_1.__importDefault(require("node:fs"));
const picocolors_1 = require("picocolors");
const typeorm_1 = require("typeorm");
const ProcessLifecycle_1 = require("../util/util/ProcessLifecycle");
const SqliteDataSource_1 = require("./SqliteDataSource");
const Sql_1 = require("./Sql");
let databaseInitialization;
let shutdownHandlerRegistered = false;
let isHeadlessProcess = false;
// For typeorm cli
if (!process.env)
    isHeadlessProcess = true;
if (process.argv[1]?.endsWith("scripts/openapi.js"))
    isHeadlessProcess = true;
if (!process.env.DATABASE && !isHeadlessProcess) {
    console.log((0, picocolors_1.red)("DATABASE environment variable not set! Please set it to your database connection string.\n" +
        "Examples: postgres://user:password@localhost:5432/database or sqlite:db/meowcord.sqlite"));
    process.exit(1);
}
exports.DatabaseType = (0, Sql_1.databaseBackend)();
const applyMigrations = process.env.APPLY_DB_MIGRATIONS !== "false";
const MIGRATIONLOCK = 1;
const commonOptions = {
    entities: [node_path_1.default.join(__dirname, "entities", "*.js")],
    synchronize: process.env.DB_SYNC === "true",
    logging: process.env.DB_LOGGING === "true",
    migrations: applyMigrations ? [node_path_1.default.join(__dirname, "migration", exports.DatabaseType, "*.js")] : [],
    invalidWhereValuesBehavior: { null: "sql-null", undefined: "ignore" },
};
exports.DataSourceOptions = isHeadlessProcess
    ? undefined
    : exports.DatabaseType === "sqlite"
        ? new SqliteDataSource_1.SqliteDataSource({ ...commonOptions, database: (0, Sql_1.sqlitePath)(process.env.DATABASE) })
        : new typeorm_1.DataSource({
            ...commonOptions,
            type: "postgres",
            driver: require("pg"),
            url: process.env.DATABASE,
            connectTimeoutMS: 30000,
            poolSize: Number(process.env.DB_POOL_SIZE) || 20,
        });
const bundledEntities = () => [...Object.values(require("./entities")), ...Object.values(require("./entities/ReportMenu"))].filter((value) => typeof value === "function");
// Gets the existing database connection
function getDatabase() {
    // if (!dbConnection) throw new Error("Tried to get database before it was initialised");
    if (!exports.dbConnection)
        return null;
    return exports.dbConnection;
}
// Called once on server start
function initDatabase() {
    if (databaseInitialization)
        return databaseInitialization;
    if (exports.dbConnection?.isInitialized)
        return Promise.resolve(exports.dbConnection);
    databaseInitialization = initializeDatabase()
        .catch(async (error) => {
        exports.dbConnection = undefined;
        if (exports.DataSourceOptions.isInitialized)
            await exports.DataSourceOptions.destroy().catch((cleanupError) => console.error("[Database] Failed to close database after initialization failure", cleanupError));
        throw error;
    })
        .finally(() => {
        databaseInitialization = undefined;
    });
    return databaseInitialization;
}
const databaseErrorCode = (error) => {
    const failure = error;
    return failure?.driverError?.code ?? failure?.code;
};
async function initializeDatabase() {
    if (!process.env.DB_SYNC) {
        const supported = ["postgres", "sqlite"];
        if (!supported.includes(exports.DatabaseType)) {
            console.log("[Database]" +
                (0, picocolors_1.red)(` We don't have migrations for DB type '${exports.DatabaseType}'` +
                    ` To ignore, set DB_SYNC=true in your env. https://docs.spacebar.chat/setup/server/configuration/env/`));
            process.exit(1);
        }
    }
    console.log(`[Database] ${(0, picocolors_1.yellow)(`Connecting to ${exports.DatabaseType} db`)}`);
    if (process.env.DATABASE_ENTITIES === "bundled")
        Object.assign(exports.DataSourceOptions.options, { entities: bundledEntities() });
    let retries = 0;
    do {
        try {
            exports.dbConnection = await exports.DataSourceOptions.initialize();
        }
        catch (error) {
            const code = databaseErrorCode(error);
            if (!code ||
                !(code.startsWith("08") ||
                    ["57P01", "57P02", "57P03", "53300", "ECONNREFUSED", "ECONNRESET", "ETIMEDOUT", "EHOSTUNREACH", "ENETUNREACH", "EPIPE", "EAI_AGAIN"].includes(code)))
                throw error;
            console.error("[Database] Could not connect to database after", retries, "retries:", error);
        }
    } while (!exports.dbConnection && retries++ < 10);
    if (!exports.dbConnection)
        throw new Error("[Database] FATAL: Could not connect to database!");
    // Crude way of detecting if the migrations table exists.
    const dbExists = async (queryRunner) => {
        if (exports.DatabaseType === "sqlite") {
            const rows = await (queryRunner ?? exports.dbConnection).query("SELECT 1 FROM sqlite_master WHERE type='table' AND name='config'");
            return rows.length > 0;
        }
        try {
            // do not globally import to avoid circular references
            await require("./entities/Config").ConfigEntity.count();
            return true;
        }
        catch (error) {
            if (databaseErrorCode(error) === "42P01")
                return false;
            throw error;
        }
    };
    if (applyMigrations) {
        const qr = exports.dbConnection.createQueryRunner();
        let migrationLockAcquired = false;
        try {
            if (exports.DatabaseType === "sqlite")
                await qr.startTransaction();
            if (exports.DatabaseType === "postgres") {
                await qr.query(`Select pg_advisory_lock(${MIGRATIONLOCK})`);
                migrationLockAcquired = true;
            }
            if (!(await dbExists(qr))) {
                console.log("[Database] This appears to be a fresh database. Running initial DDL.");
                const initialPath = node_path_1.default.join(__dirname, "migration", exports.DatabaseType + "-initial.js");
                if (node_fs_1.default.existsSync(initialPath)) {
                    console.log("[Database] Found initial migration file, running it.");
                    await new (require(`./migration/${exports.DatabaseType}-initial`).initial0)().up(qr);
                }
                else
                    console.log("[Database] No initial migration file found at '", initialPath, "', skipping.");
            }
            console.log("[Database] Applying missing migrations, if any.", process.env.APPLY_DB_MIGRATIONS);
            if (exports.DatabaseType === "sqlite") {
                await new typeorm_1.MigrationExecutor(exports.dbConnection, qr).executePendingMigrations();
                await qr.commitTransaction();
            }
            else
                await exports.dbConnection.runMigrations();
        }
        finally {
            try {
                if (qr.isTransactionActive)
                    await qr.rollbackTransaction();
                if (migrationLockAcquired)
                    await qr.query(`Select pg_advisory_unlock(${MIGRATIONLOCK})`);
            }
            finally {
                await qr.release();
            }
        }
    }
    else {
        console.log("[Database] Skipping migrations as per config.");
        while (!(await dbExists())) {
            console.log("[Database] Database does not exist, and we are not running migrations... Waiting 1 seconds...");
            await new Promise((r) => void setTimeout(r, 5000));
        }
    }
    if (!shutdownHandlerRegistered) {
        ProcessLifecycle_1.ProcessLifecycle.eventEmitter.on("stopped", async () => await closeDatabase());
        shutdownHandlerRegistered = true;
    }
    console.log(`[Database] ${(0, picocolors_1.green)("Connected")}`);
    return exports.dbConnection;
}
async function closeDatabase() {
    if (exports.DataSourceOptions.isInitialized)
        await exports.DataSourceOptions.destroy();
    if (exports.dbConnection?.isInitialized)
        await exports.dbConnection?.destroy();
    exports.dbConnection = undefined;
}
//# sourceMappingURL=Database.js.map