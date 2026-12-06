"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const Sql_1 = require("@spacebar/database/Sql");
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const router = (0, express_1.Router)({ mergeParams: true });
const cache = new Map();
router.get("/", (0, middlewares_1.route)({
    responses: {
        200: {},
        403: {
            body: "APIErrorResponse",
        },
    },
}), async (req, res) => {
    const { guild_id } = req.params;
    await database_1.Member.IsInGuildOrFail(req.user_id, guild_id);
    const cached = cache.get(guild_id);
    if (cached && Date.now() - cached.at < 10 * 60 * 1000)
        return res.json({ items: cached.items });
    const emojis = await database_1.Emoji.find({ where: { guild_id }, select: { id: true } });
    if (!emojis.length)
        return res.json({ items: [] });
    let rows;
    if ((0, Sql_1.isSqlite)()) {
        const recent = await (0, database_1.getDatabase)().query(`SELECT content, reactions FROM messages WHERE channel_id IN (SELECT id FROM channels WHERE guild_id = $1) ORDER BY id DESC LIMIT 5000`, [guild_id]);
        const known = new Set(emojis.map((emoji) => emoji.id));
        const uses = new Map();
        const add = (id, count) => {
            if (id && known.has(id))
                uses.set(id, (uses.get(id) ?? 0) + count);
        };
        for (const message of recent) {
            for (const reaction of message.reactions ?? [])
                add(reaction.emoji.id, reaction.count ?? 1);
            for (const match of (message.content ?? "").matchAll(/<a?:\w+:(\d+)>/g))
                add(match[1], 1);
        }
        rows = [...uses.entries()]
            .sort((a, b) => b[1] - a[1])
            .slice(0, 20)
            .map(([emoji_id]) => ({ emoji_id }));
    }
    else {
        rows = await (0, database_1.getDatabase)().query(`WITH recent AS (
                    SELECT content, reactions FROM messages
                    WHERE channel_id IN (SELECT id FROM channels WHERE guild_id = $1)
                    ORDER BY id DESC LIMIT 5000
                ), used AS (
                    SELECT r->'emoji'->>'id' AS emoji_id, COALESCE((r->>'count')::int, 1) AS uses
                    FROM recent, jsonb_array_elements(COALESCE(recent.reactions, '[]'::jsonb)) r
                    UNION ALL
                    SELECT (regexp_matches(COALESCE(content, ''), '<a?:\\w+:(\\d+)>', 'g'))[1], 1 FROM recent
                )
                SELECT emoji_id, SUM(uses) AS uses FROM used
                WHERE emoji_id = ANY($2)
                GROUP BY emoji_id ORDER BY uses DESC LIMIT 20`, [guild_id, emojis.map((e) => e.id)]);
    }
    const items = rows.map((row, i) => ({ emoji_id: row.emoji_id, emoji_rank: i + 1 }));
    cache.set(guild_id, { at: Date.now(), items });
    return res.json({ items });
});
exports.default = router;
//# sourceMappingURL=top-emojis.js.map