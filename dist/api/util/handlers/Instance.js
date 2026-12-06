"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.pruneTemporarySessions = pruneTemporarySessions;
exports.initInstance = initInstance;
const Sql_1 = require("@spacebar/database/Sql");
const database_1 = require("@spacebar/database");
const ProcessLifecycle_1 = require("../../../util/util/ProcessLifecycle");
let timer;
let pruning;
let stopping = false;
function pruneTemporarySessions() {
    if (stopping)
        return pruning ?? Promise.resolve();
    if (pruning)
        return pruning;
    pruning = (async () => {
        const cutoff = new Date(Date.now() - 60 * 60 * 1000);
        await (0, database_1.getDatabase)().query(`DELETE FROM "sessions" WHERE "session_id" IN (
                SELECT "session_id" FROM "sessions" WHERE "last_seen" = '${(0, Sql_1.isSqlite)() ? "1970-01-01 00:00:00.000" : "1970-01-01 00:00:00"}' AND "created_at" < $1
                ORDER BY "created_at", "session_id" LIMIT 500 ${(0, Sql_1.sqlForUpdate)(true)}
            ) AND "last_seen" = '${(0, Sql_1.isSqlite)() ? "1970-01-01 00:00:00.000" : "1970-01-01 00:00:00"}' AND "created_at" < $1`, [cutoff]);
    })().finally(() => {
        pruning = undefined;
    });
    return pruning;
}
async function initInstance() {
    if (timer || stopping)
        return;
    timer = setInterval(() => void pruneTemporarySessions().catch((error) => console.error("[Instance] Temporary session cleanup failed", error)), 5 * 60 * 1000);
    timer.unref();
    ProcessLifecycle_1.ProcessLifecycle.eventEmitter.once("stopping", async () => {
        stopping = true;
        clearInterval(timer);
        await Promise.allSettled(pruning ? [pruning] : []);
    });
}
//# sourceMappingURL=Instance.js.map