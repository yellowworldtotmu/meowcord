"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const util_1 = require("@spacebar/util");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({
    spacebarOnly: true,
    authentication: "never",
}), async (req, res) => {
    const kind = /^(icon|wordmark)\.png$/.exec(req.params.file)?.[1];
    const source = kind && (0, util_1.emailImageSource)(kind);
    if (!kind || !source)
        return res.sendStatus(404);
    const png = await (0, util_1.emailImagePng)(kind);
    if (!png)
        return (0, util_1.sendBrandImage)(res, source, "no-cache");
    res.set("Cache-Control", "public, max-age=21600").type("png").send(png);
});
exports.default = router;
//# sourceMappingURL=#file.js.map