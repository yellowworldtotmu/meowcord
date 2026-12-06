"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const tslib_1 = require("tslib");
const node_crypto_1 = tslib_1.__importDefault(require("node:crypto"));
const express_1 = require("express");
const file_type_1 = require("file-type");
const HTTPError_1 = require("lambert-server/HTTPError");
const util_1 = require("@spacebar/util");
const util_2 = require("../util");
const ALLOWED_MIME_TYPES = ["image/png", "image/jpeg", "image/webp", "image/avif", "image/gif"];
const router = (0, express_1.Router)({ mergeParams: true });
router.post("/:event_id", (0, util_2.internalUpload)(async (req, res) => {
    if (!(0, util_1.isRequestSignature)(req.headers.signature))
        throw new HTTPError_1.HTTPError("Invalid request signature");
    if (!req.file)
        throw new HTTPError_1.HTTPError("Missing file");
    const { buffer, size } = req.file;
    const { event_id } = req.params;
    const type = await (0, file_type_1.fileTypeFromBuffer)(buffer);
    if (!type || !ALLOWED_MIME_TYPES.includes(type.mime))
        throw new HTTPError_1.HTTPError("Invalid file type");
    const hash = node_crypto_1.default.createHash("md5").update(buffer).digest("hex");
    await util_2.storage.set(`guild-events/${event_id}/${hash}`, buffer);
    return res.json({
        id: hash,
        content_type: type.mime,
        size,
        url: `${util_1.Config.get().cdn.endpointPublic}${req.baseUrl}/${event_id}/${hash}`,
    });
}));
router.get("/:event_id/:hash", util_2.setCacheControl, async (req, res) => {
    const { event_id, hash } = req.params;
    const file = await util_2.storage.get(`guild-events/${event_id}/${hash.split(".")[0]}`);
    if (!file)
        throw new HTTPError_1.HTTPError("not found", 404);
    const type = await (0, file_type_1.fileTypeFromBuffer)(file);
    res.set("Content-Type", (0, util_2.safeMediaType)(type?.mime));
    return res.send(file);
});
router.delete("/:event_id/:hash", async (req, res) => {
    if (!(0, util_1.isRequestSignature)(req.headers.signature))
        throw new HTTPError_1.HTTPError("Invalid request signature");
    const { event_id, hash } = req.params;
    await util_2.storage.delete(`guild-events/${event_id}/${hash}`);
    return res.send({ success: true });
});
exports.default = router;
//# sourceMappingURL=guild-events.js.map