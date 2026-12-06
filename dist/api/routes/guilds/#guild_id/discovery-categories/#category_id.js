"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const HTTPError_1 = require("lambert-server/HTTPError");
const middlewares_1 = require("@spacebar/api/middlewares");
const Discovery_1 = require("@spacebar/api/util/handlers/Discovery");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const router = (0, express_1.Router)({ mergeParams: true });
const load = async (req) => {
    const { guild_id, category_id } = req.params;
    const id = Number(category_id);
    if (!Number.isInteger(id) || !(await database_1.Categories.exists({ where: { id } })))
        throw new HTTPError_1.HTTPError("Unknown discovery category", 404);
    const guild = await database_1.Guild.findOneOrFail({ where: { id: guild_id } });
    return { guild, id, current: (0, Discovery_1.discoveryMetadata)(guild) };
};
const save = async (guild, current, categoryIds) => {
    guild.discovery_metadata = { ...current, category_ids: categoryIds };
    await guild.save();
    await (0, Discovery_1.indexDiscoveryGuild)(guild.id);
};
router.put("/", (0, middlewares_1.route)({ permission: "MANAGE_GUILD", description: "Add a secondary discovery category to the server" }), async (req, res) => {
    const { guild, id, current } = await load(req);
    if (id === current.primary_category_id || current.category_ids.includes(id))
        return res.sendStatus(204);
    if (current.category_ids.length >= util_1.DISCOVERY_MAX_CATEGORIES - 1)
        throw new HTTPError_1.HTTPError(`A server can have at most ${util_1.DISCOVERY_MAX_CATEGORIES - 1} secondary categories`, 400);
    await save(guild, current, [...current.category_ids, id]);
    res.sendStatus(204);
});
router.delete("/", (0, middlewares_1.route)({ permission: "MANAGE_GUILD", description: "Remove a secondary discovery category from the server" }), async (req, res) => {
    const { guild, id, current } = await load(req);
    if (current.category_ids.includes(id))
        await save(guild, current, current.category_ids.filter((category) => category !== id));
    res.sendStatus(204);
});
exports.default = router;
//# sourceMappingURL=#category_id.js.map