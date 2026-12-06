"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const typeorm_1 = require("typeorm");
const middlewares_1 = require("@spacebar/api/middlewares");
const inputCaps_1 = require("@spacebar/api/util/utility/inputCaps");
const database_1 = require("@spacebar/database");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({ right: "OPERATOR", spacebarOnly: true, description: "Users and servers from other instances that this instance stores, newest first" }), async (req, res) => {
    (0, inputCaps_1.assertMaxLength)("instance", req.query.instance, 300);
    const instance = typeof req.query.instance === "string" ? req.query.instance.trim().toLowerCase() : "";
    const limit = Math.min(Math.max(Number(req.query.limit) || 100, 1), 500);
    const remote = instance || (0, typeorm_1.Not)((0, typeorm_1.IsNull)());
    const [users, total_users, guilds] = await Promise.all([
        database_1.User.find({
            where: { federated_instance: remote },
            select: { id: true, username: true, global_name: true, avatar: true, federated_instance: true, created_at: true, bot: true },
            order: { id: "DESC" },
            take: limit,
        }),
        database_1.User.count({ where: { federated_instance: remote } }),
        database_1.Guild.find({
            where: { federated_instance: remote },
            select: { id: true, name: true, icon: true, federated_instance: true, member_count: true },
            order: { id: "DESC" },
            take: limit,
        }),
    ]);
    const ids = [...users, ...guilds].map((row) => row.id);
    const canonicals = ids.length ? await database_1.FederatedObject.find({ where: { local_id: (0, typeorm_1.In)(ids) } }) : [];
    const canonicalOf = new Map(canonicals.map((row) => [row.local_id, row.canonical]));
    res.json({
        total_users,
        users: users.map((user) => ({ ...user, canonical: canonicalOf.get(user.id) ?? null })),
        guilds: guilds.map((guild) => ({ ...guild, canonical: canonicalOf.get(guild.id) ?? null })),
    });
});
exports.default = router;
//# sourceMappingURL=shadows.js.map