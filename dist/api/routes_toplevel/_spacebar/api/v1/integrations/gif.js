"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const gifs_1 = require("@spacebar/integrations/gifs");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({
    spacebarOnly: true,
    authentication: "never",
    responses: {
        200: {
            body: "GifIntegrationsResponse",
        },
    },
}), (req, res) => {
    res.json({ providers: gifs_1.GifProviderManager.getProviders() });
});
exports.default = router;
//# sourceMappingURL=gif.js.map