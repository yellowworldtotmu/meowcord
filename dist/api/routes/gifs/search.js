"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const inputCaps_1 = require("@spacebar/api/util/utility/inputCaps");
const schemas_1 = require("@spacebar/schemas");
const gifs_1 = require("@spacebar/integrations/gifs");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({
    query: {
        q: {
            type: "string",
            required: true,
            description: "Search query",
        },
        media_format: {
            type: "string",
            description: "Media format",
            values: Object.keys(schemas_1.GifMediaTypes).filter((key) => isNaN(Number(key))),
        },
        locale: {
            type: "string",
            description: "Locale",
        },
        limit: {
            type: "number",
            description: "Maximum number of GIFs to return",
        },
        provider: {
            type: "string",
            description: "Provider to use",
        },
    },
    responses: {
        200: {
            body: "GifsResponse",
        },
    },
}), async (req, res) => {
    (0, inputCaps_1.assertMaxLengths)(req.query, inputCaps_1.GIF_QUERY_LIMITS);
    const impl = gifs_1.GifProviderManager.findProvider(req.query.provider);
    if (!impl)
        return res.status(503).json({
            message: "This GIF provider is not configured. Ask the instance administrator to enable it.",
        });
    const result = await impl.search(req.query).catch(() => null);
    if (result === null)
        return res.status(502).json({
            message: "The GIF provider could not complete the search. Try again or choose another provider.",
        });
    res.json(result);
});
exports.default = router;
//# sourceMappingURL=search.js.map