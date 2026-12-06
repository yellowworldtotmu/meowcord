"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const tslib_1 = require("tslib");
const express_1 = require("express");
const node_path_1 = tslib_1.__importDefault(require("node:path"));
const node_crypto_1 = require("node:crypto");
const database_1 = require("@spacebar/database");
const middlewares_1 = require("@spacebar/api/middlewares");
const localCap_1 = require("@spacebar/api/util/utility/localCap");
const router = (0, express_1.Router)();
const widgetRoot = node_path_1.default.dirname(require.resolve("@cap.js/widget"));
const wasmRoot = node_path_1.default.resolve(node_path_1.default.dirname(require.resolve("@cap.js/wasm")), "../browser");
const assets = new Map([
    ["widget.js", node_path_1.default.join(widgetRoot, "cap.min.js")],
    ["wasm-hashes.min.js", node_path_1.default.join(widgetRoot, "wasm-hashes.min.js")],
    ["cap_wasm_bg.wasm", node_path_1.default.join(wasmRoot, "cap_wasm_bg.wasm")],
    ["hashwx.wasm", node_path_1.default.join(wasmRoot, "hashwx.wasm")],
    ["pako.js", node_path_1.default.resolve(node_path_1.default.dirname(require.resolve("pako")), "dist/pako_inflate.min.js")],
]);
router.get("/:asset", (0, middlewares_1.route)({ authentication: "never" }), (req, res) => {
    const asset = assets.get(String(req.params.asset));
    if (!asset)
        return res.sendStatus(404);
    res.setHeader("Cache-Control", "public, max-age=3600");
    return res.sendFile(asset, { dotfiles: "allow" });
});
for (const action of ["challenge", "redeem"]) {
    router.post([`/${action}`, `/:context/${action}`], (0, middlewares_1.route)({ authentication: "never" }), async (req, res) => {
        const context = req.params.context ?? "register";
        if (!(0, localCap_1.isCapContext)(context))
            return res.status(404).json({ success: false, reason: "unknown_context" });
        const ipKey = (0, node_crypto_1.createHash)("sha256")
            .update(req.ip || "unknown")
            .digest("hex");
        const limit = await database_1.RateLimit.hit(`cap-request:${action}:${ipKey}`, "cap", 30, 60);
        if (limit.hits > 30) {
            res.setHeader("Retry-After", Math.max(1, Math.ceil((limit.expires_at.getTime() - Date.now()) / 1000)));
            return res.status(429).json({ success: false, reason: "rate_limited" });
        }
        res.setHeader("Cache-Control", "no-store");
        return res.json(action === "challenge" ? await (0, localCap_1.createRegistrationChallenge)(context) : await (0, localCap_1.redeemRegistrationChallenge)(req.body, context));
    });
}
exports.default = router;
//# sourceMappingURL=cap.js.map