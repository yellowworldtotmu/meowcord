"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const Discovery_1 = require("@spacebar/api/util/handlers/Discovery");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({
    responses: {
        200: {
            body: "DiscoverableGuildsSearchResponse",
        },
    },
}), async (req, res) => {
    const query = String(req.query.query ?? "");
    const { offset, limit } = (0, Discovery_1.discoveryPage)(req.query, 24);
    const categoryIds = (0, Discovery_1.discoveryCategories)(req.query.category_id).filter((id) => id >= 0);
    const hiddenIds = await (0, Discovery_1.hiddenDiscoveryGuildIds)(req.user_id);
    const [{ total, guilds }, categories] = await Promise.all([
        (0, Discovery_1.searchLocalDiscovery)({ query, categoryIds, offset, limit, hiddenIds }),
        req.query.with_counts === "true" ? (0, Discovery_1.localDiscoveryCategoryCounts)({ query, hiddenIds }) : Promise.resolve(undefined),
    ]);
    res.send({
        guilds: await (0, Discovery_1.toDiscoveryList)(guilds),
        total_count: total,
        offset,
        limit,
        categories,
    });
});
exports.default = router;
//# sourceMappingURL=search.js.map