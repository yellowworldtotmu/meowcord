"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const tslib_1 = require("tslib");
const promises_1 = tslib_1.__importDefault(require("node:fs/promises"));
const node_path_1 = tslib_1.__importDefault(require("node:path"));
const express_1 = tslib_1.__importStar(require("express"));
const middlewares_1 = require("@spacebar/api/middlewares");
const util_1 = require("@spacebar/util");
const router = (0, express_1.Router)({ mergeParams: true });
const PAGE_FOLDER = node_path_1.default.join(util_1.PUBLIC_ASSETS_FOLDER, "status");
router.get("/", (0, middlewares_1.route)({
    spacebarOnly: true,
    authentication: "never",
}), async (req, res) => {
    const page = await promises_1.default.readFile(node_path_1.default.join(PAGE_FOLDER, "index.html"), "utf8");
    res.set("Cache-Control", "no-cache").type("html").send((0, util_1.brandPage)(page));
});
// the page's own scripts and styles, so it works outside the bundle too (where /assets isn't served)
router.use(express_1.default.static(PAGE_FOLDER, {
    index: false,
    setHeaders: (res) => res.set("Cache-Control", "no-cache"),
}));
exports.default = router;
//# sourceMappingURL=status.js.map