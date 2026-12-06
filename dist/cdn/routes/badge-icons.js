"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const tslib_1 = require("tslib");
const node_crypto_1 = tslib_1.__importDefault(require("node:crypto"));
const promises_1 = tslib_1.__importDefault(require("node:fs/promises"));
const node_path_1 = tslib_1.__importDefault(require("node:path"));
const express_1 = require("express");
const file_type_1 = require("file-type");
const util_1 = require("@spacebar/util");
const HTTPError_1 = require("lambert-server/HTTPError");
const util_2 = require("../util");
const BUNDLED_BADGES = node_path_1.default.join(util_1.ASSETS_FOLDER, "badge-icons");
const ALLOWED_MIME_TYPES = ["image/png", "image/jpeg", "image/webp", "image/avif", "image/gif"];
const router = (0, express_1.Router)({ mergeParams: true });
// custom instance badges; clients always request `<icon>.png`, whatever the real format is
router.post("/", (0, util_2.internalUpload)(async (req, res) => {
    if (!(0, util_1.isRequestSignature)(req.headers.signature))
        throw new HTTPError_1.HTTPError("Invalid request signature");
    if (!req.file)
        throw new HTTPError_1.HTTPError("Missing file");
    const { buffer, size } = req.file;
    const type = await (0, file_type_1.fileTypeFromBuffer)(buffer);
    if (!type || !ALLOWED_MIME_TYPES.includes(type.mime))
        throw new HTTPError_1.HTTPError("Invalid file type");
    const hash = node_crypto_1.default.createHash("md5").update(buffer).digest("hex");
    await util_2.storage.set(`badge-icons/${hash}.png`, buffer);
    return res.json({
        id: hash,
        content_type: type.mime,
        size,
        url: `${util_1.Config.get().cdn.endpointPublic}${req.baseUrl}/${hash}.png`,
    });
}));
router.get("/:badge_id", util_2.setCacheControl, async (req, res) => {
    const { badge_id } = req.params;
    if (!/^[\w-]+\.png$/.test(badge_id))
        return (0, util_2.setCacheControlNotFound)(req, res);
    const key = `badge-icons/${badge_id}`;
    const stored = await util_2.storage.get(key);
    if (!stored) {
        const png = await promises_1.default.readFile(node_path_1.default.join(BUNDLED_BADGES, badge_id)).catch(() => null);
        if (png)
            return res.type("image/png").send(png);
        const svg = await promises_1.default.readFile(node_path_1.default.join(BUNDLED_BADGES, `${node_path_1.default.basename(badge_id, ".png")}.svg`)).catch(() => null);
        if (svg)
            return res.type("image/svg+xml").send(svg);
    }
    const file = stored ?? (/^[0-9a-f]{32}\.png$/.test(badge_id) ? await (0, util_2.fetchUpstreamAsset)(key, `https://cdn.discordapp.com/badge-icons/${badge_id}`) : null);
    if (!file)
        return (0, util_2.setCacheControlNotFound)(req, res);
    const type = await (0, file_type_1.fileTypeFromBuffer)(file);
    res.set("Content-Type", (0, util_2.safeMediaType)(type?.mime));
    return res.send(file);
});
exports.default = router;
//# sourceMappingURL=badge-icons.js.map