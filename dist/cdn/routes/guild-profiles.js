"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const tslib_1 = require("tslib");
const node_crypto_1 = tslib_1.__importDefault(require("node:crypto"));
const express_1 = require("express");
const file_type_1 = require("file-type");
const HTTPError_1 = require("lambert-server/HTTPError");
const util_1 = require("@spacebar/util");
const util_2 = require("../util");
const federationMedia_1 = require("../util/federationMedia");
// TODO: check premium and animated pfp are allowed in the config
// TODO: generate different sizes of icon
// TODO: generate different image types of icon
// TODO: delete old icons
const ANIMATED_MIME_TYPES = ["image/apng", "image/gif", "image/gifv"];
const STATIC_MIME_TYPES = ["image/png", "image/jpeg", "image/webp", "image/avif", "image/svg+xml", "image/svg"];
const ALLOWED_MIME_TYPES = [...ANIMATED_MIME_TYPES, ...STATIC_MIME_TYPES];
const router = (0, express_1.Router)({ mergeParams: true });
router.post("/", (0, util_2.internalUpload)(async (req, res) => {
    if (!(0, util_1.isRequestSignature)(req.headers.signature))
        throw new HTTPError_1.HTTPError("Invalid request signature");
    if (!req.file)
        throw new HTTPError_1.HTTPError("Missing file");
    const { buffer, size } = req.file;
    const { guild_id, user_id } = req.params;
    let hash = node_crypto_1.default.createHash("md5").update(buffer).digest("hex");
    const type = await (0, file_type_1.fileTypeFromBuffer)(buffer);
    if (!type || !ALLOWED_MIME_TYPES.includes(type.mime))
        throw new HTTPError_1.HTTPError("Invalid file type");
    if (ANIMATED_MIME_TYPES.includes(type.mime))
        hash = `a_${hash}`; // animated icons have a_ infront of the hash
    const path = `guilds/${guild_id}/users/${user_id}/avatars/${hash}`;
    const endpoint = util_1.Config.get().cdn.endpointPublic;
    await util_2.storage.set(path, buffer);
    return res.json({
        id: hash,
        content_type: type.mime,
        size,
        url: `${endpoint}${req.baseUrl}/${user_id}/${hash}`,
    });
}));
router.get("/", util_2.setCacheControl, async (req, res) => {
    const { guild_id } = req.params;
    let { user_id } = req.params;
    user_id = user_id.split(".")[0]; // remove .file extension
    const path = `guilds/${guild_id}/users/${user_id}/avatars`;
    const file = await util_2.storage.get(path);
    if (!file)
        throw new HTTPError_1.HTTPError("not found", 404);
    const type = await (0, file_type_1.fileTypeFromBuffer)(file);
    res.set("Content-Type", (0, util_2.safeMediaType)(type?.mime));
    return res.send(file);
});
router.get("/:hash", util_2.setCacheControl, async (req, res) => {
    const { guild_id, user_id } = req.params;
    let { hash } = req.params;
    hash = hash.split(".")[0]; // remove .file extension
    const path = `guilds/${guild_id}/users/${user_id}/avatars/${hash}`;
    const file = await util_2.storage.get(path);
    if (!file && (await (0, federationMedia_1.sendRemoteMemberMedia)(req, res, guild_id, user_id, req.baseUrl.endsWith("/banners") ? "banners" : "avatars", req.params.hash)))
        return;
    if (!file)
        throw new HTTPError_1.HTTPError("not found", 404);
    const type = await (0, file_type_1.fileTypeFromBuffer)(file);
    res.set("Content-Type", (0, util_2.safeMediaType)(type?.mime));
    return res.send(file);
});
router.delete("/:id", async (req, res) => {
    if (!(0, util_1.isRequestSignature)(req.headers.signature))
        throw new HTTPError_1.HTTPError("Invalid request signature");
    const { guild_id, user_id, id } = req.params;
    const path = `guilds/${guild_id}/users/${user_id}/avatars/${id}`;
    await util_2.storage.delete(path);
    return res.send({ success: true });
});
exports.default = router;
//# sourceMappingURL=guild-profiles.js.map