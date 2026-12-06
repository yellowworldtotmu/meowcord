"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const tslib_1 = require("tslib");
const node_crypto_1 = tslib_1.__importDefault(require("node:crypto"));
const express_1 = require("express");
const file_type_1 = require("file-type");
const HTTPError_1 = require("lambert-server/HTTPError");
const util_1 = require("@spacebar/util");
const util_2 = require("../util");
const ANIMATED_MIME_TYPES = ["image/apng", "image/gif", "image/gifv"];
const ALLOWED_MIME_TYPES = [...ANIMATED_MIME_TYPES, "image/png", "image/jpeg", "image/webp", "image/avif"];
const router = (0, express_1.Router)({ mergeParams: true });
router.post("/:guild_id/banner", (0, util_2.internalUpload)(async (req, res) => {
    if (!(0, util_1.isRequestSignature)(req.headers.signature))
        throw new HTTPError_1.HTTPError("Invalid request signature");
    if (!req.file)
        throw new HTTPError_1.HTTPError("Missing file");
    const { buffer, size } = req.file;
    const { guild_id } = req.params;
    const type = await (0, file_type_1.fileTypeFromBuffer)(buffer);
    if (!type || !ALLOWED_MIME_TYPES.includes(type.mime))
        throw new HTTPError_1.HTTPError("Invalid file type");
    const md5 = node_crypto_1.default.createHash("md5").update(buffer).digest("hex");
    const hash = ANIMATED_MIME_TYPES.includes(type.mime) ? `a_${md5}` : md5;
    await util_2.storage.set(`guild-space/${guild_id}/banner/${hash}`, buffer);
    return res.json({
        id: hash,
        content_type: type.mime,
        size,
        url: `${util_1.Config.get().cdn.endpointPublic}${req.baseUrl}/${guild_id}/banner/${hash}`,
    });
}));
router.get("/:guild_id/banner/:hash", util_2.setCacheControl, async (req, res) => {
    const { guild_id, hash } = req.params;
    const file = await util_2.storage.get(`guild-space/${guild_id}/banner/${hash.split(".")[0]}`);
    if (!file)
        return (0, util_2.setCacheControlNotFound)(req, res);
    const type = await (0, file_type_1.fileTypeFromBuffer)(file);
    res.set("Content-Type", (0, util_2.safeMediaType)(type?.mime));
    return res.send(file);
});
router.delete("/:guild_id/banner/:hash", async (req, res) => {
    if (!(0, util_1.isRequestSignature)(req.headers.signature))
        throw new HTTPError_1.HTTPError("Invalid request signature");
    const { guild_id, hash } = req.params;
    await util_2.storage.delete(`guild-space/${guild_id}/banner/${hash}`);
    return res.send({ success: true });
});
exports.default = router;
//# sourceMappingURL=guild-space.js.map