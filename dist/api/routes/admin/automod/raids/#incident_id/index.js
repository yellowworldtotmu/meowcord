"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.findIncident = findIncident;
const express_1 = require("express");
const typeorm_1 = require("typeorm");
const HTTPError_1 = require("lambert-server/HTTPError");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const index_1 = require("../index");
const router = (0, express_1.Router)({ mergeParams: true });
async function findIncident(id) {
    const incident = /^\d{1,20}$/.test(id) ? await database_1.RaidIncident.findOne({ where: { id } }) : null;
    if (!incident)
        throw new HTTPError_1.HTTPError("Unknown incident", 404);
    return incident;
}
router.get("/", (0, middlewares_1.route)({
    right: "VIEW_MODERATION",
    spacebarOnly: true,
    description: "One incident with every account in it, how often automod acted on each and the actions staff took",
}), async (req, res) => {
    const incident = await findIncident(req.params.incident_id);
    const ids = incident.user_ids ?? [];
    const [users, counts] = await Promise.all([
        ids.length
            ? database_1.User.find({
                where: { id: (0, typeorm_1.In)(ids) },
                select: {
                    id: true,
                    username: true,
                    discriminator: true,
                    global_name: true,
                    avatar: true,
                    suspended_until: true,
                    disabled: true,
                    federated_instance: true,
                    created_at: true,
                },
            })
            : [],
        database_1.AutomodAction.createQueryBuilder("a")
            .select("a.user_id", "user_id")
            .addSelect("COUNT(*)", "count")
            .where("a.incident_id = :id", { id: incident.id })
            .groupBy("a.user_id")
            .getRawMany(),
    ]);
    const [serialized] = await (0, index_1.serializeIncidents)([incident], 0);
    res.set("Cache-Control", "no-store");
    res.json({
        ...serialized,
        users: ids.map((id) => {
            const user = users.find((entry) => entry.id === id);
            return {
                id,
                user: user ? (0, index_1.publicRaidUser)(user) : null,
                actions: Number(counts.find((row) => String(row.user_id) === id)?.count ?? 0),
            };
        }),
    });
});
exports.default = router;
//# sourceMappingURL=index.js.map