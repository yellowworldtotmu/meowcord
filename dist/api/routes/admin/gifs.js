"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const util_1 = require("@spacebar/util");
const gifs_1 = require("@spacebar/integrations/gifs");
const lambert_server_1 = require("lambert-server");
const router = (0, express_1.Router)({ mergeParams: true });
const settings = () => {
    const config = util_1.Config.get().integrations.gifs;
    return {
        enabled: config.enabled,
        defaultProvider: config.defaultProvider,
        klipy: {
            enabled: config.klipy.enabled,
            key_set: !!(config.klipy.apiKey || config.klipy.apiKeyPath),
        },
        tenor: {
            enabled: config.tenor.enabled,
            key_set: !!(config.tenor.apiKey || config.tenor.apiKeyPath),
        },
        providers: gifs_1.GifProviderManager.getProviders(),
    };
};
router.get("/", (0, middlewares_1.route)({ right: "OPERATOR", spacebarOnly: true }), (_req, res) => res.json(settings()));
router.patch("/", (0, middlewares_1.route)({ right: "OPERATOR", spacebarOnly: true }), async (req, res) => {
    const body = req.body;
    if (!body || typeof body !== "object" || Array.isArray(body) || Object.keys(body).some((key) => !["enabled", "defaultProvider", "klipy", "tenor"].includes(key)))
        throw new lambert_server_1.HTTPError("Invalid GIF settings", 400);
    if (body.enabled !== undefined && typeof body.enabled !== "boolean")
        throw new lambert_server_1.HTTPError("Invalid GIF setting", 400);
    if (body.defaultProvider !== undefined && !["klipy", "tenor"].includes(body.defaultProvider))
        throw new lambert_server_1.HTTPError("Invalid GIF provider", 400);
    const patch = {};
    for (const provider of ["klipy", "tenor"]) {
        const value = body[provider];
        if (value === undefined)
            continue;
        if (!value || typeof value !== "object" || Array.isArray(value) || Object.keys(value).some((key) => !["enabled", "apiKey", "clearKey"].includes(key)))
            throw new lambert_server_1.HTTPError("Invalid GIF provider settings", 400);
        if (value.enabled !== undefined && typeof value.enabled !== "boolean")
            throw new lambert_server_1.HTTPError("Invalid GIF provider setting", 400);
        if (value.apiKey !== undefined && (typeof value.apiKey !== "string" || value.apiKey.length > 512 || /[\s/?#]/.test(value.apiKey)))
            throw new lambert_server_1.HTTPError("Invalid API key", 400);
        if (value.clearKey !== undefined && typeof value.clearKey !== "boolean")
            throw new lambert_server_1.HTTPError("Invalid API key setting", 400);
        patch[provider] = {
            ...(value.enabled === undefined ? {} : { enabled: value.enabled }),
            ...(value.apiKey ? { apiKey: value.apiKey } : {}),
            ...(value.clearKey ? { apiKey: null, apiKeyPath: null } : {}),
        };
    }
    await util_1.Config.set({
        integrations: {
            gifs: {
                ...patch,
                ...(body.enabled === undefined ? {} : { enabled: body.enabled }),
                ...(body.defaultProvider === undefined ? {} : { defaultProvider: body.defaultProvider }),
            },
        },
    });
    await gifs_1.GifProviderManager.init();
    res.json(settings());
});
exports.default = router;
//# sourceMappingURL=gifs.js.map