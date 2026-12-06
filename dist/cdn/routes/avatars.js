"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getAvatar = void 0;
const tslib_1 = require("tslib");
const node_crypto_1 = tslib_1.__importDefault(require("node:crypto"));
const promises_1 = tslib_1.__importDefault(require("node:fs/promises"));
const node_path_1 = require("node:path");
const express_1 = require("express");
const file_type_1 = require("file-type");
const util_1 = require("@spacebar/util");
const HTTPError_1 = require("lambert-server/HTTPError");
const util_2 = require("../util");
const federationMedia_1 = require("../util/federationMedia");
// TODO: generate different sizes of icon
// TODO: generate different image types of icon
const ANIMATED_MIME_TYPES = ["image/apng", "image/gif", "image/gifv"];
const STATIC_MIME_TYPES = ["image/png", "image/jpeg", "image/webp", "image/avif", "image/svg+xml", "image/svg"];
const ALLOWED_MIME_TYPES = [...ANIMATED_MIME_TYPES, ...STATIC_MIME_TYPES];
const CLIENT_WUMPUS_USER_ID = "47835198259242069";
const router = (0, express_1.Router)({ mergeParams: true });
router.post("/:user_id", (0, util_2.internalUpload)(async (req, res) => {
    if (!(0, util_1.isRequestSignature)(req.headers.signature))
        throw new HTTPError_1.HTTPError("Invalid request signature");
    if (!req.file)
        throw new HTTPError_1.HTTPError("Missing file");
    const { buffer, size } = req.file;
    const { user_id } = req.params;
    let hash = node_crypto_1.default.createHash("md5").update(buffer).digest("hex");
    const type = await (0, file_type_1.fileTypeFromBuffer)(buffer);
    if (!type || !ALLOWED_MIME_TYPES.includes(type.mime))
        throw new HTTPError_1.HTTPError("Invalid file type");
    if (ANIMATED_MIME_TYPES.includes(type.mime))
        hash = `a_${hash}`; // animated icons have a_ infront of the hash
    const path = `avatars/${user_id}/${hash}`;
    const endpoint = util_1.Config.get().cdn.endpointPublic;
    await util_2.storage.set(path, buffer);
    return res.json({
        id: hash,
        content_type: type.mime,
        size,
        url: `${endpoint}${req.baseUrl}/${user_id}/${hash}`,
    });
}));
router.get("/:user_id", util_2.setCacheControl, async (req, res) => {
    let { user_id } = req.params;
    user_id = user_id.split(".")[0]; // remove .file extension
    const path = `avatars/${user_id}`;
    const file = await util_2.storage.get(path);
    if (!file)
        throw new HTTPError_1.HTTPError("not found", 404);
    const type = await (0, file_type_1.fileTypeFromBuffer)(file);
    res.set("Content-Type", (0, util_2.safeMediaType)(type?.mime));
    return res.send(file);
});
const getAvatar = async (req, res) => {
    const { user_id } = req.params;
    let { hash } = req.params;
    hash = hash.split(".")[0]; // remove .file extension
    const path = `avatars/${user_id}/${hash}`;
    const file = await util_2.storage.get(path);
    if (!file && (await (0, federationMedia_1.sendRemoteFallback)(req, res, user_id, (remote) => `/avatars/${remote}/${req.params.hash}`)))
        return;
    if (!file && user_id === CLIENT_WUMPUS_USER_ID) {
        const fallback = (0, node_path_1.join)(util_1.DEFAULT_AVATARS_FOLDER, "0.png");
        if (await promises_1.default.stat(fallback).catch(() => null))
            return res.type("png").sendFile(fallback, { cacheControl: false, dotfiles: "allow" });
        return res.type("image/svg+xml").send((0, util_1.defaultAvatarSvg)(0));
    }
    if (!file)
        throw new HTTPError_1.HTTPError("not found", 404);
    const type = await (0, file_type_1.fileTypeFromBuffer)(file);
    res.set("Content-Type", (0, util_2.safeMediaType)(type?.mime));
    return res.send(file);
};
exports.getAvatar = getAvatar;
router.get("/:user_id/:hash", util_2.setCacheControl, exports.getAvatar);
router.get("/:user_id/archived/:avatar_id/:hash", util_2.setCacheControl, exports.getAvatar);
router.delete("/:user_id/:id", async (req, res) => {
    if (!(0, util_1.isRequestSignature)(req.headers.signature))
        throw new HTTPError_1.HTTPError("Invalid request signature");
    const { user_id, id } = req.params;
    const path = `avatars/${user_id}/${id}`;
    await util_2.storage.delete(path);
    return res.send({ success: true });
});
exports.default = router;
//# sourceMappingURL=avatars.js.map