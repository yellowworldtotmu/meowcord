"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const middlewares_1 = require("@spacebar/api/middlewares");
const node_crypto_1 = require("node:crypto");
const util_1 = require("@spacebar/util");
const express_1 = require("express");
const router = (0, express_1.Router)({ mergeParams: true });
router.post("/", (0, middlewares_1.route)({
    responses: { 200: { body: "CreateFingerprintResponse" } },
    spacebarOnly: false, // not part of public openapi
    authentication: "never",
}), (req, res) => {
    const snowflake = util_1.Snowflake.generate();
    return res.json({
        fingerprint: `${snowflake}.${(0, node_crypto_1.createHash)("sha512").update(snowflake).digest("base64")}`,
    });
});
exports.default = router;
//# sourceMappingURL=fingerprint.js.map