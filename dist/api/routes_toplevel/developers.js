"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const tslib_1 = require("tslib");
const promises_1 = tslib_1.__importDefault(require("node:fs/promises"));
const node_path_1 = tslib_1.__importDefault(require("node:path"));
const express_1 = tslib_1.__importStar(require("express"));
const middlewares_1 = require("@spacebar/api/middlewares");
const util_1 = require("@spacebar/util");
const CompressedStatic_1 = require("../../util/util/CompressedStatic");
const router = (0, express_1.Router)({ mergeParams: true });
const PAGE_FOLDER = node_path_1.default.join(util_1.PUBLIC_ASSETS_FOLDER, "developers");
router.use((0, CompressedStatic_1.compressedStatic)(PAGE_FOLDER), express_1.default.static(PAGE_FOLDER, {
    index: false,
    redirect: false,
    setHeaders: (res) => res.set("Cache-Control", "no-cache"),
}));
router.get("/docs{/*splat}", (0, middlewares_1.route)({
    spacebarOnly: true,
    authentication: "never",
}), (req, res) => res.redirect(302, "https://docs.discord.food/"));
router.get("/{*splat}", (0, middlewares_1.route)({
    spacebarOnly: true,
    authentication: "never",
}), async (req, res) => {
    const { client, cdn, general } = util_1.Config.get();
    const config = JSON.stringify({
        instanceName: client.instanceName,
        icon: general.image || "/static/logo.png",
        cdn: cdn.endpointPublic?.replace(/\/+$/, "") ?? "",
        activityHost: (client.activityApplicationHost ?? "").replace(/^(https?:)?\/\//, "").replace(/\/.*$/, ""),
    }).replace(/</g, "\\u003c");
    const page = (await promises_1.default.readFile(node_path_1.default.join(PAGE_FOLDER, "index.html"), "utf8"))
        .replace("{{CONFIG}}", config)
        .replace("{{TITLE}}", `${client.instanceName.replace(/[<>&"]/g, "")} Developer Portal`);
    res.set("Cache-Control", "no-cache");
    res.type("html").send(page);
});
exports.default = router;
//# sourceMappingURL=developers.js.map