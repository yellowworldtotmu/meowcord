"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const tslib_1 = require("tslib");
const node_path_1 = tslib_1.__importDefault(require("node:path"));
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const util_1 = require("@spacebar/util");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({
    spacebarOnly: true,
    authentication: "never",
}), (req, res) => {
    res.set("Cache-Control", "public, max-age=21600");
    return res.sendFile(node_path_1.default.join(util_1.ASSETS_FOLDER, "openapi.json"), { dotfiles: "allow" });
});
exports.default = router;
//# sourceMappingURL=openapi.json.js.map