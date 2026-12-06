"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const tslib_1 = require("tslib");
const node_crypto_1 = tslib_1.__importDefault(require("node:crypto"));
const express_1 = require("express");
const file_type_1 = require("file-type");
const HTTPError_1 = require("lambert-server/HTTPError");
const util_1 = require("@spacebar/util");
const util_2 = require("../util");
const DEFAULT_SOUND_IDS = ["1", "2", "3", "4", "5", "6", "7"];
const router = (0, express_1.Router)({ mergeParams: true });
const pathPrefix = "soundboard-sounds";
router.post("/:sound_id", util_2.validateServerAuth, (0, util_2.internalUpload)(async (req, res) => {
    if (!req.file)
        throw new HTTPError_1.HTTPError("Missing file");
    const { buffer, size } = req.file;
    const { sound_id } = req.params;
    const type = await (0, file_type_1.fileTypeFromBuffer)(buffer);
    if (!type?.mime.startsWith("audio/") && type?.mime !== "video/ogg" && type?.mime !== "video/webm")
        throw new HTTPError_1.HTTPError("Invalid file type");
    await util_2.storage.set(`${pathPrefix}/${sound_id}`, buffer);
    return res.json({
        id: node_crypto_1.default.createHash("md5").update(buffer).digest("hex"),
        content_type: type.mime,
        size,
        url: `${util_1.Config.get().cdn.endpointPublic?.replace(/\/+$/, "")}/${pathPrefix}/${sound_id}`,
    });
}));
router.get("/:sound_id", util_2.setCacheControl, async (req, res) => {
    const sound_id = req.params.sound_id.split(".")[0];
    const path = `${pathPrefix}/${sound_id}`;
    const file = (await util_2.storage.get(path)) ?? (DEFAULT_SOUND_IDS.includes(sound_id) ? await (0, util_2.fetchUpstreamAsset)(path, `https://cdn.discordapp.com/soundboard-sounds/${sound_id}`) : null);
    if (!file)
        return (0, util_2.setCacheControlNotFound)(req, res);
    const type = await (0, file_type_1.fileTypeFromBuffer)(file);
    res.set("Content-Type", (0, util_2.safeMediaType)(type?.mime ?? "audio/mpeg"));
    return res.send(file);
});
router.delete("/:sound_id", util_2.validateServerAuth, async (req, res) => {
    await util_2.storage.delete(`${pathPrefix}/${req.params.sound_id}`);
    return res.send({ success: true });
});
exports.default = router;
//# sourceMappingURL=soundboard-sounds.js.map