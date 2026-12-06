"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const Discovery_1 = require("@spacebar/api/util/handlers/Discovery");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({
    responses: {
        200: {
            body: "DiscoverableGuildsResponse",
        },
    },
}), async (req, res) => {
    const { offset, limit } = (0, Discovery_1.discoveryPage)(req.query);
    const { total, guilds } = await (0, Discovery_1.searchLocalDiscovery)({
        categoryIds: (0, Discovery_1.discoveryCategories)(req.query.categories),
        offset,
        limit,
        hiddenIds: await (0, Discovery_1.hiddenDiscoveryGuildIds)(req.user_id),
    });
    res.send({ total, guilds: await (0, Discovery_1.toDiscoveryList)(guilds), offset, limit });
});
exports.default = router;
//# sourceMappingURL=index.js.map