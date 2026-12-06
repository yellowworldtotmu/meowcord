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
    const logo = (0, util_1.instanceLogo)();
    if (logo)
        return (0, util_1.sendBrandImage)(res, logo);
    res.set("Cache-Control", "public, max-age=21600")
        .type("image/svg+xml")
        .send((0, util_1.wordmarkSvg)(undefined, await (0, util_1.instanceIconDataUri)()));
});
exports.default = router;
//# sourceMappingURL=wordmark.js.map