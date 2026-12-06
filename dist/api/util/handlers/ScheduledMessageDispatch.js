"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.SCHEDULED_MESSAGE_LEASE_MS = void 0;
exports.dispatchClaimedScheduledMessage = dispatchClaimedScheduledMessage;
const Sql_1 = require("@spacebar/database/Sql");
const node_crypto_1 = require("node:crypto");
exports.SCHEDULED_MESSAGE_LEASE_MS = 300_000;
async function dispatchClaimedScheduledMessage(query, id, send, onlyDue = false, messageId) {
    const token = (0, node_crypto_1.randomUUID)();
    const [scheduled] = (await query((0, Sql_1.sqlReturning)(`UPDATE "scheduled_messages" SET "claim_token" = $2, "claim_until" = $3${messageId ? `, "message_id" = COALESCE("message_id", $4)` : ""}
        WHERE "id" = $1 AND "state" = 0 AND ("claim_until" IS NULL OR "claim_until" <= ${(0, Sql_1.sqlNow)()}) ${onlyDue ? `AND "send_at" <= ${(0, Sql_1.sqlNow)()}` : ""} RETURNING *`), [id, token, new Date(Date.now() + exports.SCHEDULED_MESSAGE_LEASE_MS), ...(messageId ? [messageId] : [])]));
    if (!scheduled)
        return false;
    let renewing;
    const heartbeat = setInterval(() => {
        if (renewing)
            return;
        renewing = query(`UPDATE "scheduled_messages" SET "claim_until" = $3 WHERE "id" = $1 AND "claim_token" = $2`, [
            id,
            token,
            new Date(Date.now() + exports.SCHEDULED_MESSAGE_LEASE_MS),
        ])
            .catch((error) => console.error(`[ScheduledMessages] failed to renew delivery lease for ${id}`, error))
            .finally(() => {
            renewing = undefined;
        });
    }, exports.SCHEDULED_MESSAGE_LEASE_MS / 3).unref();
    try {
        const failure = await send(scheduled);
        const completed = (await query(failure === null
            ? (0, Sql_1.sqlReturning)(`DELETE FROM "scheduled_messages" WHERE "id" = $1 AND "claim_token" = $2 RETURNING "id"`)
            : (0, Sql_1.sqlReturning)(`UPDATE "scheduled_messages" SET "state" = $3, "claim_token" = NULL, "claim_until" = NULL WHERE "id" = $1 AND "claim_token" = $2 RETURNING "id"`), failure === null ? [id, token] : [id, token, failure]));
        return failure === null && completed.length > 0;
    }
    finally {
        clearInterval(heartbeat);
        await renewing;
    }
}
//# sourceMappingURL=ScheduledMessageDispatch.js.map