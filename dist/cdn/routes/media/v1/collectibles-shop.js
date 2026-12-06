"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const tslib_1 = require("tslib");
const express_1 = require("express");
const HTTPError_1 = require("lambert-server/HTTPError");
const file_type_1 = require("file-type");
const util_1 = require("../../../util");
const util_2 = require("@spacebar/util");
const federationMedia_1 = require("../../../util/federationMedia");
const node_crypto_1 = tslib_1.__importDefault(require("node:crypto"));
const ANIMATED_MIME_TYPES = ["image/apng", "image/gif", "image/gifv"];
const STATIC_MIME_TYPES = ["image/png", "image/jpeg", "image/webp", "image/avif", "image/svg+xml", "image/svg"];
const REMOTE_ART = new RegExp(`^(\\d{1,20})\\/(${util_2.COLLECTIBLE_ART_SLOTS.join("|")})$`);
const STEAM_ART = /^(\d{19})\/(animated|static)$/;
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/:sku_id/static", util_1.setCacheControl, async (req, res) => {
    const { sku_id } = req.params;
    const basePath = `collectibles-shop/${sku_id}`;
    let file;
    if (await util_1.storage.exists(basePath + "/static")) {
        file = await util_1.storage.get(basePath + "/static");
    }
    else if (await util_1.storage.exists(basePath + "/animated")) {
        file = await util_1.storage.get(basePath + "/animated");
    }
    else
        return sendUpstream(req, res, `${sku_id}/static`);
    const type = await (0, file_type_1.fileTypeFromBuffer)(file);
    res.set("Content-Type", (0, util_1.safeMediaType)(type?.mime));
    return res.send(file);
});
router.get("/:sku_id/animated", util_1.setCacheControl, async (req, res) => {
    const { sku_id } = req.params;
    const basePath = `collectibles-shop/${sku_id}`;
    let file;
    if (await util_1.storage.exists(basePath + "/animated")) {
        file = await util_1.storage.get(basePath + "/animated");
    }
    else if (await util_1.storage.exists(basePath + "/static")) {
        file = await util_1.storage.get(basePath + "/static");
    }
    else
        return sendUpstream(req, res, `${sku_id}/animated`);
    const type = await (0, file_type_1.fileTypeFromBuffer)(file);
    res.set("Content-Type", (0, util_1.safeMediaType)(type?.mime));
    return res.send(file);
});
// any other art (nameplate videos, frame layers, the admin panel's uploads) is served from storage first
router.get("/*path", util_1.setCacheControl, async (req, res) => {
    const asset = [req.params.path].flat().join("/");
    if (!validAssetPath(asset))
        return (0, util_1.setCacheControlNotFound)(req, res);
    const file = await util_1.storage.get(`collectibles-shop/${asset}`);
    if (!file)
        return sendUpstream(req, res, asset);
    res.set("Content-Type", (await (0, file_type_1.fileTypeFromBuffer)(file))?.mime ?? "application/octet-stream");
    return res.send(file);
});
const validAssetPath = (asset) => {
    const segments = asset.split("/");
    return segments.length <= 4 && segments.every((x) => /^[a-z0-9_-]{1,64}$/i.test(x));
};
async function sendUpstream(req, res, asset) {
    if (!validAssetPath(asset))
        return (0, util_1.setCacheControlNotFound)(req, res);
    const path = `collectibles-shop-upstream/${asset}`;
    const stored = await util_1.storage.get(path);
    if (stored)
        return (0, util_1.sendAsset)(res, stored, asset);
    const steam = STEAM_ART.exec(asset);
    const frame = steam && (0, util_2.steamFrameBySku)(steam[1]);
    if (steam && frame) {
        const slot = steam[2];
        const file = await (0, util_1.fetchUpstreamAsset)(`steam-frames/${frame.asset}/${slot}`, (0, util_2.steamFrameArtUrl)(frame, slot));
        if (!file)
            return (0, util_1.setCacheControlNotFound)(req, res);
        return (0, util_1.sendAsset)(res, file, asset);
    }
    const art = REMOTE_ART.exec(asset);
    if (art && (await (0, federationMedia_1.sendRemoteFallback)(req, res, art[1], (remote) => `/media/v1/collectibles-shop/${remote}/${art[2]}`)))
        return;
    const file = await (0, util_1.fetchUpstreamAsset)(path, `https://cdn.discordapp.com/media/v1/collectibles-shop/${asset}`);
    if (!file)
        return (0, util_1.setCacheControlNotFound)(req, res);
    return (0, util_1.sendAsset)(res, file, asset);
}
router.post("/:sku_id/animated", util_1.validateServerAuth, (0, util_1.internalUpload)(async (req, res) => {
    if (!req.file)
        throw new HTTPError_1.HTTPError("Missing file");
    const { buffer, size } = req.file;
    const { sku_id } = req.params;
    let hash = node_crypto_1.default.createHash("md5").update(buffer).digest("hex");
    const type = await (0, file_type_1.fileTypeFromBuffer)(buffer);
    if (!type || !ANIMATED_MIME_TYPES.includes(type.mime))
        throw new HTTPError_1.HTTPError("Invalid file type");
    if (ANIMATED_MIME_TYPES.includes(type.mime))
        hash = `a_${hash}`; // animated icons have a_ infront of the hash
    const path = `collectibles-shop/${sku_id}/animated`;
    await util_1.storage.set(path, buffer);
    return res.json({
        id: sku_id,
        hash: hash,
        content_type: type.mime,
        size,
        url: `${util_2.Config.get().cdn.endpointPublic}media/v1/collectibles-shop/${sku_id}/animated`,
    });
}));
router.post("/:sku_id/static", util_1.validateServerAuth, (0, util_1.internalUpload)(async (req, res) => {
    if (!req.file)
        throw new HTTPError_1.HTTPError("Missing file");
    const { buffer, size } = req.file;
    const { sku_id } = req.params;
    const hash = node_crypto_1.default.createHash("md5").update(buffer).digest("hex");
    const type = await (0, file_type_1.fileTypeFromBuffer)(buffer);
    if (!type || !STATIC_MIME_TYPES.includes(type.mime))
        throw new HTTPError_1.HTTPError("Invalid file type");
    const path = `collectibles-shop/${sku_id}/static`;
    await util_1.storage.set(path, buffer);
    return res.json({
        id: sku_id,
        hash: hash,
        content_type: type.mime,
        size,
        url: `${util_2.Config.get().cdn.endpointPublic}media/v1/collectibles-shop/${sku_id}/static`,
    });
}));
// the admin panel's store uploads: any art slot under a SKU, such as <sku>/video or <sku>/<layer id>/static
const UPLOAD_MIME_TYPES = [...STATIC_MIME_TYPES, ...ANIMATED_MIME_TYPES, "video/webm", "video/mp4"];
router.post("/*path", util_1.validateServerAuth, (0, util_1.internalUpload)(async (req, res) => {
    if (!req.file)
        throw new HTTPError_1.HTTPError("Missing file");
    const asset = [req.params.path].flat().join("/");
    if (!validAssetPath(asset) || asset.split("/").length < 2)
        throw new HTTPError_1.HTTPError("Invalid asset path");
    const { buffer, size } = req.file;
    const type = await (0, file_type_1.fileTypeFromBuffer)(buffer);
    if (!type || !UPLOAD_MIME_TYPES.includes(type.mime))
        throw new HTTPError_1.HTTPError("Invalid file type");
    await util_1.storage.set(`collectibles-shop/${asset}`, buffer);
    return res.json({
        id: asset,
        hash: node_crypto_1.default.createHash("md5").update(buffer).digest("hex"),
        content_type: type.mime,
        size,
    });
}));
router.delete("/*path", util_1.validateServerAuth, async (req, res) => {
    const asset = [req.params.path].flat().join("/");
    if (!validAssetPath(asset))
        throw new HTTPError_1.HTTPError("Invalid asset path");
    if (await util_1.storage.exists(`collectibles-shop/${asset}`))
        await util_1.storage.delete(`collectibles-shop/${asset}`);
    return res.json({ success: true });
});
exports.default = router;
//# sourceMappingURL=collectibles-shop.js.map