"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const inputCaps_1 = require("@spacebar/api/util/utility/inputCaps");
const gifs_1 = require("@spacebar/integrations/gifs");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({
    query: {
        q: { type: "string", description: "Search query" },
        limit: { type: "number", description: "Maximum number of suggestions" },
        locale: { type: "string", description: "Locale" },
        provider: { type: "string", description: "Provider to use" },
    },
    responses: { 200: {} },
}), async (req, res) => {
    (0, inputCaps_1.assertMaxLengths)(req.query, inputCaps_1.GIF_QUERY_LIMITS);
    const provider = gifs_1.GifProviderManager.findProvider(req.query.provider);
    const q = String(req.query.q ?? "").trim();
    if (!provider?.suggest || !q)
        return res.json([]);
    res.json(await provider
        .suggest({
        q,
        limit: Number(req.query.limit) || 5,
        locale: req.query.locale ?? "en",
    })
        .catch(() => []));
});
exports.default = router;
//# sourceMappingURL=suggest.js.map