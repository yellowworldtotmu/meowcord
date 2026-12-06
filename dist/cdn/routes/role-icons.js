"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const tslib_1 = require("tslib");
const node_crypto_1 = tslib_1.__importDefault(require("node:crypto"));
const express_1 = require("express");
const file_type_1 = require("file-type");
const HTTPError_1 = require("lambert-server/HTTPError");
const util_1 = require("@spacebar/util");
const util_2 = require("../util");
//Role icons ---> avatars.ts modified
// TODO: check user rights and perks and animated pfp are allowed in the policies
// TODO: generate different sizes of icon
// TODO: generate different image types of icon
const STATIC_MIME_TYPES = ["image/png", "image/jpeg", "image/webp", "image/avif", "image/svg+xml", "image/svg"];
const ALLOWED_MIME_TYPES = [...STATIC_MIME_TYPES];
const router = (0, express_1.Router)({ mergeParams: true });
router.post("/:role_id", (0, util_2.internalUpload)(async (req, res) => {
    if (!(0, util_1.isRequestSignature)(req.headers.signature))
        throw new HTTPError_1.HTTPError("Invalid request signature");
    if (!req.file)
        throw new HTTPError_1.HTTPError("Missing file");
    const { buffer, size } = req.file;
    const { role_id } = req.params;
    const hash = node_crypto_1.default.createHash("md5").update(buffer).digest("hex");
    const type = await (0, file_type_1.fileTypeFromBuffer)(buffer);
    if (!type || !ALLOWED_MIME_TYPES.includes(type.mime))
        throw new HTTPError_1.HTTPError("Invalid file type");
    const path = `role-icons/${role_id}/${hash}.png`;
    const endpoint = util_1.Config.get().cdn.endpointPublic;
    await util_2.storage.set(path, buffer);
    return res.json({
        id: hash,
        content_type: type.mime,
        size,
        url: `${endpoint}${req.baseUrl}/${role_id}/${hash}`,
    });
}));
router.get("/:role_id", util_2.setCacheControl, async (req, res) => {
    const { role_id } = req.params;
    //role_id = role_id.split(".")[0]; // remove .file extension
    const path = `role-icons/${role_id}`;
    const file = await util_2.storage.get(path);
    if (!file)
        throw new HTTPError_1.HTTPError("not found", 404);
    const type = await (0, file_type_1.fileTypeFromBuffer)(file);
    res.set("Content-Type", (0, util_2.safeMediaType)(type?.mime));
    return res.send(file);
});
router.get("/:role_id/:hash", util_2.setCacheControl, async (req, res) => {
    const { role_id, hash } = req.params;
    //hash = hash.split(".")[0]; // remove .file extension
    const requested_extension = hash.split(".")[1];
    const role_icon_hash = hash.split(".")[0];
    let file = null;
    const extensions_to_try = [requested_extension, "png", "jpg", "jpeg", "webp", "svg"];
    for (let i = 0; i < extensions_to_try.length; i++) {
        file = await util_2.storage.get(`role-icons/${role_id}/${role_icon_hash}.${extensions_to_try[i]}`);
        if (file)
            break;
    }
    if (!file)
        throw new HTTPError_1.HTTPError("not found", 404);
    const type = await (0, file_type_1.fileTypeFromBuffer)(file);
    res.set("Content-Type", (0, util_2.safeMediaType)(type?.mime));
    return res.send(file);
});
router.delete("/:role_id/:id", async (req, res) => {
    if (!(0, util_1.isRequestSignature)(req.headers.signature))
        throw new HTTPError_1.HTTPError("Invalid request signature");
    const { role_id, id } = req.params;
    const path = `role-icons/${role_id}/${id}`;
    await util_2.storage.delete(path);
    return res.send({ success: true });
});
exports.default = router;
//# sourceMappingURL=role-icons.js.map