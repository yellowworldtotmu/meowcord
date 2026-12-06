"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.reserveMfaAttempt = reserveMfaAttempt;
exports.consumeMfaTicket = consumeMfaTicket;
const tslib_1 = require("tslib");
const Sql_1 = require("@spacebar/database/Sql");
const node_crypto_1 = tslib_1.__importDefault(require("node:crypto"));
async function reserveMfaAttempt(store, ticket, expires) {
    const hash = node_crypto_1.default.createHash("sha256").update(ticket).digest("hex");
    await store.query(`DELETE FROM "mfa_ticket_attempts" WHERE "ticket_hash" IN
        (SELECT "ticket_hash" FROM "mfa_ticket_attempts" WHERE "expires_at" < ${(0, Sql_1.sqlNow)()} ORDER BY "expires_at" LIMIT 100)`);
    const rows = await store.query((0, Sql_1.sqlReturning)(`INSERT INTO "mfa_ticket_attempts" ("ticket_hash", "attempts", "consumed", "expires_at") VALUES ($1, 1, false, $2)
        ON CONFLICT ("ticket_hash") DO UPDATE SET "attempts" = "mfa_ticket_attempts"."attempts" + 1
        WHERE "mfa_ticket_attempts"."attempts" < 5 AND NOT "mfa_ticket_attempts"."consumed"
            AND "mfa_ticket_attempts"."expires_at" > ${(0, Sql_1.sqlNow)()} RETURNING "ticket_hash"`), [hash, new Date(expires)]);
    return rows.length ? hash : null;
}
async function consumeMfaTicket(store, hash) {
    const rows = await store.query((0, Sql_1.sqlReturning)(`UPDATE "mfa_ticket_attempts" SET "consumed" = true WHERE "ticket_hash" = $1
        AND NOT "consumed" AND "expires_at" > ${(0, Sql_1.sqlNow)()} RETURNING "ticket_hash"`), [hash]);
    return rows.length === 1;
}
//# sourceMappingURL=mfaAttempt.js.map