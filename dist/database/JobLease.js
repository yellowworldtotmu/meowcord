"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.JOB_LEASE_MS = void 0;
exports.claimJobLease = claimJobLease;
exports.withJobLease = withJobLease;
exports.pauseJob = pauseJob;
exports.resumeJob = resumeJob;
const node_crypto_1 = require("node:crypto");
const Database_1 = require("./Database");
const Sql_1 = require("./Sql");
exports.JOB_LEASE_MS = 60_000;
async function claimJobLease(name, untilMs, holder = (0, node_crypto_1.randomUUID)()) {
    const rows = (await (0, Database_1.getDatabase)().query((0, Sql_1.sqlReturning)(`INSERT INTO "job_leases" ("name", "holder", "expires_at") VALUES ($1, $2, $3)
        ON CONFLICT ("name") DO UPDATE SET "holder" = excluded."holder", "expires_at" = excluded."expires_at" WHERE "job_leases"."expires_at" <= $4 RETURNING "holder"`), [name, holder, untilMs, Date.now()]));
    return rows.length ? holder : null;
}
async function withJobLease(name, work, holdForMs = 0) {
    const started = Date.now();
    const holder = await claimJobLease(name, Math.max(started + exports.JOB_LEASE_MS, started + holdForMs));
    if (!holder)
        return { held: false };
    const database = (0, Database_1.getDatabase)();
    let renewing;
    const heartbeat = setInterval(() => {
        if (renewing)
            return;
        renewing = database
            .query(`UPDATE "job_leases" SET "expires_at" = $3 WHERE "name" = $1 AND "holder" = $2`, [name, holder, Math.max(Date.now() + exports.JOB_LEASE_MS, started + holdForMs)])
            .catch((error) => console.error(`[Jobs] couldn't renew the lease of ${name}`, error))
            .finally(() => {
            renewing = undefined;
        });
    }, exports.JOB_LEASE_MS / 3).unref();
    try {
        return { held: true, value: await work() };
    }
    finally {
        clearInterval(heartbeat);
        await renewing;
        const release = started + holdForMs > Date.now()
            ? database.query(`UPDATE "job_leases" SET "expires_at" = $3 WHERE "name" = $1 AND "holder" = $2`, [name, holder, started + holdForMs])
            : database.query(`DELETE FROM "job_leases" WHERE "name" = $1 AND "holder" = $2`, [name, holder]);
        await release.catch((error) => console.error(`[Jobs] couldn't release the lease of ${name}`, error));
    }
}
async function pauseJob(name, untilMs) {
    await (0, Database_1.getDatabase)().query(`INSERT INTO "job_leases" ("name", "holder", "expires_at") VALUES ($1, 'paused', $2) ON CONFLICT ("name") DO UPDATE SET "holder" = 'paused', "expires_at" = excluded."expires_at"`, [name, untilMs]);
}
async function resumeJob(name) {
    await (0, Database_1.getDatabase)().query(`DELETE FROM "job_leases" WHERE "name" = $1 AND "holder" = 'paused'`, [name]);
}
//# sourceMappingURL=JobLease.js.map