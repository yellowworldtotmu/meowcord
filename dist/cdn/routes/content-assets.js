"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const util_1 = require("../util");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/:file", util_1.setCacheControl, async (req, res) => {
    const file = req.params.file;
    if (!/^[0-9a-f]{32,64}(\.[a-z0-9]{2,6})?$/i.test(file))
        return (0, util_1.setCacheControlNotFound)(req, res);
    const path = `content-assets/${file}`;
    const data = (await util_1.storage.get(path)) ?? (await (0, util_1.fetchUpstreamAsset)(path, `https://cdn.discordapp.com/assets/content/${file}`));
    if (!data)
        return (0, util_1.setCacheControlNotFound)(req, res);
    return (0, util_1.sendAsset)(res, data, file);
});
exports.default = router;
//# sourceMappingURL=content-assets.js.map