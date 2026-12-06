"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const Discovery_1 = require("@spacebar/api/util/handlers/Discovery");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({
    responses: {
        200: {
            body: "GuildRecommendationsResponse",
        },
    },
    spacebarOnly: false,
}), async (req, res) => {
    const { limit } = (0, Discovery_1.discoveryPage)({ limit: req.query.limit }, 24);
    const genLoadId = (size) => [...Array(size)].map(() => Math.floor(Math.random() * 16).toString(16)).join("");
    const { guilds } = await (0, Discovery_1.searchLocalDiscovery)({ offset: 0, limit, hiddenIds: await (0, Discovery_1.hiddenDiscoveryGuildIds)(req.user_id) });
    res.status(200).send({
        recommended_guilds: await (0, Discovery_1.toDiscoveryList)(guilds),
        load_id: `server_recs/${genLoadId(32)}`,
    });
});
exports.default = router;
//# sourceMappingURL=guild-recommendations.js.map