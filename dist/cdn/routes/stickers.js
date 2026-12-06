"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const tslib_1 = require("tslib");
const node_crypto_1 = tslib_1.__importDefault(require("node:crypto"));
const express_1 = require("express");
const file_type_1 = require("file-type");
const HTTPError_1 = require("lambert-server/HTTPError");
const util_1 = require("@spacebar/util");
const database_1 = require("@spacebar/database");
const schemas_1 = require("@spacebar/schemas");
const util_2 = require("@spacebar/api/util");
const util_3 = require("../util");
const federationMedia_1 = require("../util/federationMedia");
const ANIMATED_MIME_TYPES = ["image/apng", "image/gif", "image/gifv"];
const STATIC_MIME_TYPES = ["image/png", "image/jpeg", "image/webp", "image/avif", "image/svg+xml", "image/svg"];
const ALLOWED_MIME_TYPES = [...ANIMATED_MIME_TYPES, ...STATIC_MIME_TYPES];
const router = (0, express_1.Router)({ mergeParams: true });
const pathPrefix = "stickers";
router.post("/:sticker_id", (0, util_3.internalUpload)(async (req, res) => {
    if (!(0, util_1.isRequestSignature)(req.headers.signature))
        throw new HTTPError_1.HTTPError("Invalid request signature");
    if (!req.file)
        throw new HTTPError_1.HTTPError("Missing file");
    const { buffer, size } = req.file;
    const { sticker_id } = req.params;
    let hash = node_crypto_1.default.createHash("md5").update(buffer).digest("hex");
    const type = (await (0, file_type_1.fileTypeFromBuffer)(buffer)) ?? (isLottie(buffer) ? { mime: "application/json" } : undefined);
    if (!type || ![...ALLOWED_MIME_TYPES, "application/json"].includes(type.mime))
        throw new HTTPError_1.HTTPError("Invalid file type");
    if (ANIMATED_MIME_TYPES.includes(type.mime))
        hash = `a_${hash}`;
    const path = `${pathPrefix}/${sticker_id}`;
    const endpoint = util_1.Config.get().cdn.endpointPublic;
    await util_3.storage.set(path, buffer);
    return res.json({
        id: hash,
        content_type: type.mime,
        size,
        url: `${endpoint}${req.baseUrl}/${sticker_id}`,
    });
}));
router.get("/:sticker_id", util_3.setCacheControl, async (req, res) => {
    let { sticker_id } = req.params;
    sticker_id = sticker_id.split(".")[0]; // remove .file extension
    const path = `${pathPrefix}/${sticker_id}`;
    const file = (await util_3.storage.get(path)) ?? (await fetchStandardSticker(sticker_id, path));
    if (!file && (await (0, federationMedia_1.sendRemoteFallback)(req, res, sticker_id, (remote) => `/${pathPrefix}/${remote}${(0, federationMedia_1.extension)(String(req.params.sticker_id))}`)))
        return;
    if (!file)
        return (0, util_3.setCacheControlNotFound)(req, res);
    const type = await (0, file_type_1.fileTypeFromBuffer)(file);
    res.set("Content-Type", type ? (0, util_3.safeMediaType)(type.mime) : isLottie(file) ? "application/json" : "application/octet-stream");
    return res.send(file);
});
function isLottie(buffer) {
    if (buffer[0] !== 0x7b)
        return false;
    try {
        const json = JSON.parse(buffer.toString("utf8"));
        return typeof json === "object" && json !== null && "layers" in json;
    }
    catch {
        return false;
    }
}
async function fetchStandardSticker(sticker_id, path) {
    if (!/^\d+$/.test(sticker_id))
        return null;
    const find = () => database_1.Sticker.findOne({
        where: { id: sticker_id, type: schemas_1.StickerType.STANDARD, pack_upload: false },
        select: { id: true, format_type: true },
    });
    let sticker = await find();
    if (!sticker && !(await database_1.Sticker.exists({ where: { id: sticker_id } }))) {
        await (0, util_2.ensureStandardStickerPacks)().catch(() => null);
        sticker = await find();
    }
    if (!sticker)
        return null;
    const extension = sticker.format_type === schemas_1.StickerFormatType.LOTTIE ? "json" : sticker.format_type === schemas_1.StickerFormatType.GIF ? "gif" : "png";
    const url = `https://cdn.discordapp.com/stickers/${sticker_id}.${extension}`;
    return (0, util_3.fetchUpstreamAsset)(path, url);
}
router.delete("/:sticker_id/", async (req, res) => {
    if (!(0, util_1.isRequestSignature)(req.headers.signature))
        throw new HTTPError_1.HTTPError("Invalid request signature");
    const { sticker_id } = req.params;
    const path = `${pathPrefix}/${sticker_id}`;
    await util_3.storage.delete(path);
    return res.send({ success: true });
});
exports.default = router;
//# sourceMappingURL=stickers.js.map