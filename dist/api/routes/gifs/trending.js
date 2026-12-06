"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const middlewares_1 = require("@spacebar/api/middlewares");
const inputCaps_1 = require("@spacebar/api/util/utility/inputCaps");
const express_1 = require("express");
const gifs_1 = require("@spacebar/integrations/gifs");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({
    query: {
        locale: {
            type: "string",
            description: "Locale",
        },
        provider: {
            type: "string",
            description: "Provider to use",
        },
    },
    responses: {
        200: {
            body: "TrendingGifsResponse",
        },
    },
}), async (req, res) => {
    (0, inputCaps_1.assertMaxLengths)(req.query, inputCaps_1.GIF_QUERY_LIMITS);
    const provider = gifs_1.GifProviderManager.findProvider(req.query.provider);
    if (!provider)
        return res.status(503).json({ message: "This GIF provider is not configured." });
    const [trendingCategories, trendingGifs] = await Promise.all([
        provider.getTrendingCategories(req.query).catch(() => null),
        provider.getTrendingGifs(req.query).catch(() => null),
    ]);
    if (trendingCategories === null || trendingGifs === null)
        return res.status(502).json({ message: "The GIF provider is temporarily unavailable." });
    res.json({
        categories: trendingCategories,
        gifs: trendingGifs,
    });
});
exports.default = router;
//# sourceMappingURL=trending.js.map