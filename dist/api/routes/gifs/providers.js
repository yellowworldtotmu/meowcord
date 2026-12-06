"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const util_1 = require("@spacebar/util");
const gifs_1 = require("@spacebar/integrations/gifs");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({}), (_req, res) => res.json({
    defaultProvider: util_1.Config.get().integrations.gifs.defaultProvider,
    providers: gifs_1.GifProviderManager.getProviders(),
}));
exports.default = router;
//# sourceMappingURL=providers.js.map