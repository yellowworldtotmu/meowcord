"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CLOUD_UPLOAD_TTL_MS = void 0;
exports.sweepExpiredCloudUploads = sweepExpiredCloudUploads;
exports.startCloudUploadSweeper = startCloudUploadSweeper;
const ProcessLifecycle_1 = require("../../../util/util/ProcessLifecycle");
const database_1 = require("@spacebar/database");
const JobLease_1 = require("@spacebar/database/JobLease");
const util_1 = require("@spacebar/util");
exports.CLOUD_UPLOAD_TTL_MS = 24 * 60 * 60 * 1000;
const BATCH = 100;
const SNOWFLAKE_EPOCH = 1420070400000;
let stopping = false;
let workerTimer;
let running = null;
async function sweepBatch(now, after, until) {
    const db = (0, database_1.getDatabase)();
    const cutoff = (BigInt(Math.max(0, now - exports.CLOUD_UPLOAD_TTL_MS - SNOWFLAKE_EPOCH)) << 22n).toString();
    const expired = (await db.query(`SELECT CAST("id" AS text) AS id, CAST("user_id" AS text) AS user_id, "upload_filename" FROM "cloud_attachments" WHERE CAST("id" AS bigint) < CAST($1 AS bigint) AND CAST("id" AS bigint) > CAST($2 AS bigint)
        ORDER BY CAST("id" AS bigint) LIMIT ${BATCH}`, [cutoff, after]));
    const owners = [...new Set(expired.flatMap((upload) => (upload.user_id ? [upload.user_id] : [])))];
    const scheduled = owners.length
        ? (await db.query(`SELECT CAST("user_id" AS text) AS user_id, "payload" FROM "scheduled_messages" WHERE "state" = 0 AND "user_id" IN (${owners.map((_, index) => `$${index + 1}`).join(", ")})`, owners))
        : [];
    const held = new Set(scheduled.flatMap(({ user_id, payload }) => {
        const parsed = (typeof payload === "string" ? JSON.parse(payload) : payload);
        return (parsed?.attachments ?? []).flatMap((attachment) => (typeof attachment?.uploaded_filename === "string" ? [`${user_id}:${attachment.uploaded_filename}`] : []));
    }));
    for (const upload of expired) {
        if (stopping || Date.now() >= until)
            break;
        if (held.has(`${upload.user_id}:${upload.upload_filename}`))
            continue;
        try {
            await (0, util_1.deleteFile)(`/attachments/${upload.upload_filename.split("/").map(encodeURIComponent).join("/")}`);
        }
        catch (error) {
            const [remaining] = await db.query(`SELECT 1 AS remaining FROM "cloud_attachments" WHERE "id" = $1`, [upload.id]);
            if (!remaining)
                continue;
            console.error(`[CloudUploads] couldn't delete expired upload ${upload.id}`, error);
        }
    }
    return { scanned: expired.length, last: expired.at(-1)?.id ?? after };
}
async function sweep(now, until) {
    await (0, JobLease_1.withJobLease)("cloud-uploads", async () => {
        let after = "0";
        while (!stopping && Date.now() < until) {
            const { scanned, last } = await sweepBatch(now, after, until);
            if (scanned < BATCH)
                return;
            after = last;
            await new Promise((resolve) => void setImmediate(resolve));
        }
    });
}
function sweepExpiredCloudUploads(now = Date.now(), until = Infinity) {
    if (stopping)
        return running ?? Promise.resolve();
    if (running)
        return running;
    running = sweep(now, until)
        .catch((error) => console.error("[CloudUploads] failed to sweep expired uploads", error))
        .finally(() => {
        running = null;
    });
    return (0, util_1.trackBackground)(running);
}
function startCloudUploadSweeper() {
    if (workerTimer || stopping)
        return workerTimer;
    const initial = setTimeout(() => sweepExpiredCloudUploads(), 15_000);
    workerTimer = setInterval(() => sweepExpiredCloudUploads(), 5 * 60 * 1000);
    ProcessLifecycle_1.ProcessLifecycle.eventEmitter.once("stopping", async () => {
        stopping = true;
        clearTimeout(initial);
        clearInterval(workerTimer);
        await Promise.allSettled(running ? [running] : []);
    });
    return workerTimer;
}
//# sourceMappingURL=CloudUploads.js.map