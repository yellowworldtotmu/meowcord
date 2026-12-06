"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const util_1 = require("@spacebar/util");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({
    spacebarOnly: true,
    authentication: "never",
}), (req, res) => {
    res.set("Cache-Control", "no-cache");
    return res.type("html").send((0, util_1.homePage)((0, util_1.requestOrigin)(req)));
});
exports.default = router;
//# sourceMappingURL=index.js.map