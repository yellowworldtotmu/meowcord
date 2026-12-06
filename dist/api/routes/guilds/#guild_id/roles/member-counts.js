"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const database_1 = require("@spacebar/database");
const middlewares_1 = require("@spacebar/api/middlewares");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({}), async (req, res) => {
    const { guild_id } = req.params;
    await database_1.Member.IsInGuildOrFail(req.user_id, guild_id);
    const [role_ids, rows] = await Promise.all([
        database_1.Role.find({ where: { guild_id }, select: { id: true } }),
        database_1.Member.query(`SELECT mr.role_id, CAST(COUNT(DISTINCT m.id) AS integer) AS count FROM member_roles mr JOIN members m ON m."index" = mr."index" WHERE m.guild_id = $1 GROUP BY mr.role_id`, [guild_id]),
    ]);
    const byRole = new Map(rows.map((x) => [`${x.role_id}`, x.count]));
    const counts = Object.fromEntries(role_ids.map(({ id }) => [id, byRole.get(id) ?? 0]));
    return res.json(counts);
});
exports.default = router;
//# sourceMappingURL=member-counts.js.map