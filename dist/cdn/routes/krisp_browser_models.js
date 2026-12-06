"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const util_1 = require("../util");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/:version/:file", util_1.setCacheControl, async (req, res) => {
    const { version, file } = req.params;
    if (!/^v[\w.-]{1,32}$/.test(version) || !/^[\w-]{1,64}\.kw$/.test(file))
        return (0, util_1.setCacheControlNotFound)(req, res);
    const path = `krisp_browser_models/${version}/${file}`;
    const data = (await util_1.storage.get(path)) ?? (await (0, util_1.fetchUpstreamAsset)(path, `https://cdn.discordapp.com/assets/${path}`));
    if (!data)
        return (0, util_1.setCacheControlNotFound)(req, res);
    return (0, util_1.sendAsset)(res, data, file);
});
exports.default = router;
//# sourceMappingURL=krisp_browser_models.js.map