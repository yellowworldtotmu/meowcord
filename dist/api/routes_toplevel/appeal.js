"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const tslib_1 = require("tslib");
const promises_1 = tslib_1.__importDefault(require("node:fs/promises"));
const node_path_1 = tslib_1.__importDefault(require("node:path"));
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const util_1 = require("@spacebar/util");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({
    spacebarOnly: true,
    authentication: "never",
}), async (req, res) => {
    const page = await promises_1.default.readFile(node_path_1.default.join(util_1.PUBLIC_ASSETS_FOLDER, "appeal", "index.html"), "utf8");
    res.set("Cache-Control", "no-cache").set("Referrer-Policy", "no-referrer").type("html").send((0, util_1.brandPage)(page));
});
exports.default = router;
//# sourceMappingURL=appeal.js.map