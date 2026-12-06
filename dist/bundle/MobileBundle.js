"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.sendMobileBundle = exports.mobileEndpoints = void 0;
const tslib_1 = require("tslib");
const node_fs_1 = tslib_1.__importDefault(require("node:fs"));
const node_path_1 = tslib_1.__importDefault(require("node:path"));
const util_1 = require("@spacebar/util");
const BUNDLE_PATH = node_path_1.default.join(__dirname, "..", "..", "assets", "public", "mobile", "meowcord.js");
const PLACEHOLDER = '"__MEOWCORD_ENDPOINTS__"';
const httpOrigin = (value) => {
    if (typeof value !== "string")
        return null;
    try {
        const url = new URL(value);
        return url.protocol === "https:" || url.protocol === "http:" ? url.origin : null;
    }
    catch {
        return null;
    }
};
const absolute = (value, protocols) => {
    if (!value)
        return null;
    try {
        return protocols.includes(new URL(value).protocol) ? value.replace(/\/+$/, "") : null;
    }
    catch {
        return null;
    }
};
const mobileEndpoints = (requestOrigin, instance) => {
    const override = httpOrigin(instance);
    const origin = override ?? requestOrigin;
    const fallback = { api: `${origin}/api/v9`, gateway: origin.replace(/^http/, "ws"), cdn: origin, media: origin };
    if (override)
        return fallback;
    const { api, gateway, cdn } = util_1.Config.get();
    const cdnEndpoint = absolute(cdn.endpointPublic, ["http:", "https:"]) ?? fallback.cdn;
    return {
        api: absolute(api.endpointPublic, ["http:", "https:"]) ?? fallback.api,
        gateway: absolute(gateway.endpointPublic, ["ws:", "wss:"]) ?? fallback.gateway,
        cdn: cdnEndpoint,
        media: cdnEndpoint,
    };
};
exports.mobileEndpoints = mobileEndpoints;
const sendMobileBundle = (req, res) => {
    if (!node_fs_1.default.existsSync(BUNDLE_PATH))
        return res.status(404).type("txt").send("The mobile bundle is not built. Run `bun run build:mobile`.");
    const endpoints = {
        ...(0, exports.mobileEndpoints)(`${req.protocol}://${req.get("host")}`, req.query.instance),
        e2eeTrustServer: util_1.Config.get().limits.e2ee.trustServerByDefault !== false,
        ...(req.query.debug === "1" && { debug: true }),
    };
    const code = node_fs_1.default.readFileSync(BUNDLE_PATH, "utf8").replace(PLACEHOLDER, () => JSON.stringify(JSON.stringify(endpoints)));
    res.set("Cache-Control", "no-cache").type("js").send(code);
};
exports.sendMobileBundle = sendMobileBundle;
//# sourceMappingURL=MobileBundle.js.map