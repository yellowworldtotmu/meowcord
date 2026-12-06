"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const Sql_1 = require("@spacebar/database/Sql");
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/api/util");
const schemas_1 = require("@spacebar/schemas");
const HTTPError_1 = require("lambert-server/HTTPError");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({
    right: "OPERATOR",
    spacebarOnly: true,
    description: "List users with incoming Official support conversations first",
}), async (req, res) => {
    res.set("Cache-Control", "no-store");
    const q = req.query.q ?? "";
    const offset = req.query.offset ?? "0";
    if (typeof q !== "string" || q.length > 100 || typeof offset !== "string" || !/^\d{1,7}$/.test(offset))
        throw new HTTPError_1.HTTPError("Invalid user search or page", 400);
    const database = (0, database_1.getDatabase)();
    if (!database)
        throw new HTTPError_1.HTTPError("Database unavailable", 503);
    const official = await (0, util_1.getSystemAccount)("official");
    const search = q.trim();
    const pattern = `%${search.replaceAll("\\", "\\\\").replaceAll("%", "\\%").replaceAll("_", "\\_")}%`;
    const rows = await database.query(`
        WITH conversations AS (
            SELECT channel.id AS channel_id, peer.user_id
            FROM channels channel
            JOIN recipients managed ON managed.channel_id = channel.id AND managed.user_id = $1
            JOIN recipients peer ON peer.channel_id = channel.id AND peer.user_id <> $1
            WHERE channel.type = $2 AND channel.guild_id IS NULL
            AND NOT EXISTS (SELECT 1 FROM recipients extra WHERE extra.channel_id = channel.id AND extra.user_id NOT IN ($1, peer.user_id))
        ), activity AS (
            SELECT conversations.user_id, MIN(conversations.channel_id) AS channel_id,
                MAX(message.timestamp) AS last_message_at,
                MAX(message.timestamp) FILTER (WHERE message.author_id = conversations.user_id) AS last_incoming_at
            FROM conversations LEFT JOIN messages message ON message.channel_id = conversations.channel_id
            GROUP BY conversations.user_id
        )
        SELECT person.id, person.username, person.global_name, person.discriminator, person.avatar,
            activity.channel_id, activity.last_message_at, activity.last_incoming_at
        FROM users person LEFT JOIN activity ON activity.user_id = person.id
        WHERE person.deleted = false AND person.bot = false AND person.system = false AND person.federated_instance IS NULL AND person.id <> $1
            AND ($3 = '' OR CAST(person.id AS text) = $3 OR ${(0, Sql_1.sqlLike)("person.username", "$4")} OR ${(0, Sql_1.sqlLike)("person.global_name", "$4")})
        ORDER BY (activity.last_incoming_at IS NOT NULL) DESC, activity.last_incoming_at DESC NULLS LAST,
            activity.last_message_at DESC NULLS LAST, LOWER(person.username), person.id
        LIMIT 51 OFFSET $5`, [official.id, schemas_1.ChannelType.DM, search, pattern, Number(offset)]);
    res.json({
        users: rows.slice(0, 50).map((user) => ({
            ...user,
            has_replied: !!user.last_incoming_at,
        })),
        has_more: rows.length > 50,
        offset: Number(offset) + Math.min(rows.length, 50),
    });
});
exports.default = router;
//# sourceMappingURL=index.js.map