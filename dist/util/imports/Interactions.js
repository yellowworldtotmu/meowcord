"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.INTERACTION_TOKEN_LIFETIME = void 0;
exports.storeInteraction = storeInteraction;
exports.findInteraction = findInteraction;
exports.getInteractionByToken = getInteractionByToken;
exports.acknowledgeInteraction = acknowledgeInteraction;
exports.releaseInteraction = releaseInteraction;
exports.saveInteraction = saveInteraction;
const database_1 = require("@spacebar/database");
const HTTPError_1 = require("lambert-server/HTTPError");
const ProcessLifecycle_1 = require("../util/ProcessLifecycle");
exports.INTERACTION_TOKEN_LIFETIME = 15 * 60 * 1000;
let stopping = false;
ProcessLifecycle_1.ProcessLifecycle.eventEmitter.on("stopping", () => {
    stopping = true;
});
const query = async (sql, parameters) => {
    const database = (0, database_1.getDatabase)();
    if (!database)
        throw new HTTPError_1.HTTPError("The database is not ready", 503);
    return (await database.query(sql, parameters));
};
const fromRow = (row) => row ? { ...JSON.parse(row.interaction_state), acknowledged: row.acknowledged === true || row.acknowledged === 1 } : undefined;
const serialise = ({ acknowledged, ...data }) => {
    void acknowledged;
    return JSON.stringify(data);
};
async function storeInteraction(interaction) {
    if (stopping)
        throw new HTTPError_1.HTTPError("Server is shutting down", 503);
    const now = new Date();
    const stored = { ...interaction, acknowledged: false };
    await query("DELETE FROM pending_interactions WHERE expires_at <= $1", [now]);
    await query(`INSERT INTO pending_interactions (id, token, application_id, acknowledged, interaction_state, expires_at) VALUES ($1, $2, $3, false, $4, $5)
         ON CONFLICT (id) DO UPDATE SET token = EXCLUDED.token, application_id = EXCLUDED.application_id, acknowledged = false, interaction_state = EXCLUDED.interaction_state, expires_at = EXCLUDED.expires_at`, [stored.id, stored.token, stored.applicationId, serialise(stored), new Date(now.getTime() + exports.INTERACTION_TOKEN_LIFETIME)]);
    return stored;
}
async function findInteraction(id) {
    if (!/^\d{1,20}$/.test(String(id)))
        return undefined;
    const [row] = await query("SELECT acknowledged, interaction_state FROM pending_interactions WHERE id = $1 AND expires_at > $2", [id, new Date()]);
    return fromRow(row);
}
async function getInteractionByToken(applicationId, token) {
    const [row] = await query("SELECT acknowledged, interaction_state FROM pending_interactions WHERE token = $1 AND application_id = $2 AND expires_at > $3", [
        token,
        applicationId,
        new Date(),
    ]);
    return fromRow(row);
}
async function acknowledgeInteraction(interaction) {
    const result = await query("UPDATE pending_interactions SET acknowledged = true WHERE id = $1 AND acknowledged = false AND expires_at > $2 RETURNING id", [
        interaction.id,
        new Date(),
    ]);
    const rows = Array.isArray(result[0]) ? result[0] : result;
    if (!rows.length)
        return false;
    interaction.acknowledged = true;
    return true;
}
async function releaseInteraction(interaction) {
    interaction.acknowledged = false;
    await query("UPDATE pending_interactions SET acknowledged = false, interaction_state = $2 WHERE id = $1", [interaction.id, serialise(interaction)]);
}
async function saveInteraction(interaction) {
    await query("UPDATE pending_interactions SET interaction_state = $2 WHERE id = $1", [interaction.id, serialise(interaction)]);
}
//# sourceMappingURL=Interactions.js.map