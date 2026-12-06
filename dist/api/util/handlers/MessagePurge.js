"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.purgeDeletedChannels = purgeDeletedChannels;
exports.startMessagePurger = startMessagePurger;
const Sql_1 = require("@spacebar/database/Sql");
const ProcessLifecycle_1 = require("../../../util/util/ProcessLifecycle");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const BATCH = 500;
let stopping = false;
let workerTimer;
let running = null;
let again = false;
let prunedAt = 0;
async function drain(until) {
    const db = (0, database_1.getDatabase)();
    if (Date.now() - prunedAt > 60 * 60 * 1000) {
        prunedAt = Date.now();
        await db.query(`DELETE FROM "guild_entity_deletes" WHERE "version" < $1`, [Date.now() - util_1.GUILD_VERSION_HORIZON]);
    }
    while (!stopping && Date.now() < until) {
        const processed = await db.transaction(async (manager) => {
            const [next] = (await manager.query(`SELECT "channel_id" FROM "message_purges" ORDER BY "created_at", "channel_id" LIMIT 1 ${(0, Sql_1.sqlForUpdate)(true)}`));
            if (!next)
                return false;
            const deleted = (await manager.query((0, Sql_1.sqlReturning)(`DELETE FROM "messages" WHERE "id" IN (SELECT "id" FROM "messages" WHERE "channel_id" = $1 LIMIT ${BATCH}) RETURNING id`), [next.channel_id]));
            const count = deleted.length;
            if (count >= BATCH)
                await manager.query(`UPDATE "message_purges" SET "created_at" = ${(0, Sql_1.sqlNow)()} WHERE "channel_id" = $1`, [next.channel_id]);
            else
                await manager.query(`DELETE FROM "message_purges" WHERE "channel_id" = $1`, [next.channel_id]);
            return true;
        });
        if (!processed)
            return;
        await new Promise((resolve) => void setImmediate(resolve));
    }
}
function purgeDeletedChannels(until = Infinity) {
    if (stopping)
        return running ?? Promise.resolve();
    if (running) {
        again = true;
        return running;
    }
    running = (async () => {
        do {
            again = false;
            await drain(until);
        } while (again && !stopping && Date.now() < until);
    })()
        .catch((e) => console.error("[MessagePurge] failed to purge messages of deleted channels", e))
        .finally(() => {
        running = null;
    });
    return (0, util_1.trackBackground)(running);
}
function startMessagePurger() {
    if (workerTimer || stopping)
        return workerTimer;
    const run = () => purgeDeletedChannels().catch((error) => console.error("[MessagePurge] failed to purge messages of deleted channels", error));
    const initial = setTimeout(run, 5_000);
    workerTimer = setInterval(run, 60_000);
    ProcessLifecycle_1.ProcessLifecycle.eventEmitter.once("stopping", async () => {
        stopping = true;
        clearTimeout(initial);
        clearInterval(workerTimer);
        await Promise.allSettled(running ? [running] : []);
    });
    return workerTimer;
}
//# sourceMappingURL=MessagePurge.js.map