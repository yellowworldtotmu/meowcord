"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.databaseReady = databaseReady;
const deadlineMs = 2000;
let pending;
let pendingDatabase;
function databaseReady(database) {
    if (!database?.isInitialized)
        return Promise.resolve(false);
    if (pending)
        return pendingDatabase === database ? pending : Promise.resolve(false);
    pendingDatabase = database;
    pending = new Promise((resolve) => {
        const timer = setTimeout(() => resolve(false), deadlineMs);
        Promise.resolve()
            .then(() => database.query("SELECT 1"))
            .then(() => resolve(database.isInitialized), () => resolve(false))
            .finally(() => {
            clearTimeout(timer);
            pending = undefined;
            pendingDatabase = undefined;
        });
    });
    return pending;
}
//# sourceMappingURL=readiness.js.map