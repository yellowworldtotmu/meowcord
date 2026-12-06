"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const tslib_1 = require("tslib");
const express_1 = require("express");
const node_crypto_1 = tslib_1.__importDefault(require("node:crypto"));
const middlewares_1 = require("@spacebar/api/middlewares");
const util_1 = require("@spacebar/util");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({
    authentication: "optional",
}), (req, res) => {
    const header = req.headers["x-fingerprint"];
    const fingerprint = req.user_id ? undefined : typeof header === "string" && header ? header : `${util_1.Snowflake.generate()}.${node_crypto_1.default.randomBytes(20).toString("base64url")}`;
    res.send({ fingerprint, assignments: (0, util_1.getUserExperiments)(req.user_id), guild_experiments: [] });
});
exports.default = router;
//# sourceMappingURL=experiments.js.map