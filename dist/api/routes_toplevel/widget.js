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
    const page = await promises_1.default.readFile(node_path_1.default.join(util_1.PUBLIC_ASSETS_FOLDER, "widget.html"), "utf8");
    const name = (0, util_1.instanceName)().replace(/[<>&"']/g, (c) => `&#${c.charCodeAt(0)};`);
    res.set("Content-security-policy", middlewares_1.EMBEDDABLE_CONTENT_SECURITY_POLICY);
    res.set("Cache-Control", "public, max-age=300").type("html").send(page.replaceAll("__INSTANCE_NAME__", name));
});
exports.default = router;
//# sourceMappingURL=widget.js.map