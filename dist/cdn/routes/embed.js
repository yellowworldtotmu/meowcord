"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const tslib_1 = require("tslib");
const promises_1 = tslib_1.__importDefault(require("node:fs/promises"));
const node_path_1 = require("node:path");
const express_1 = require("express");
const file_type_1 = require("file-type");
const HTTPError_1 = require("lambert-server/HTTPError");
const util_1 = require("@spacebar/util");
const util_2 = require("../util");
const defaultGroupDMAvatarHashMap = new Map([
    ["0", "3b70bb66089c60f8be5e214bf8574c9d"],
    ["1", "9581acd31832465bdeaa5385b0e919a3"],
    ["2", "a8a4727cf2dc2939bd3c657fad4463fa"],
    ["3", "2e46fe14586f8e95471c0917f56726b5"],
    ["4", "fac7e78de9753d4a37083bba74c1d9ef"],
    ["5", "4ab900144b0865430dc9be825c838faa"],
    ["6", "1276374a404452756f3c9cc2601508a5"],
    ["7", "904bf9f1b61f53ef4a3b7a893afeabe3"],
]);
const router = (0, express_1.Router)({ mergeParams: true });
async function getFile(path) {
    try {
        return await promises_1.default.readFile(path);
    }
    catch (error) {
        try {
            const files = await promises_1.default.readdir(path);
            if (!files.length)
                return null;
            return await promises_1.default.readFile((0, node_path_1.join)(path, files[0]));
        }
        catch (error) {
            return null;
        }
    }
}
router.get("/avatars/:id", util_2.setCacheControl, async (req, res) => {
    const id = String(req.params.id).split(".")[0];
    if (!/^\d+$/.test(id) || Number(id) >= util_1.DEFAULT_AVATAR_COLORS.length)
        throw new HTTPError_1.HTTPError("not found", 404);
    const file = (0, node_path_1.join)(util_1.DEFAULT_AVATARS_FOLDER, `${id}.png`);
    if (await promises_1.default.stat(file).catch(() => null))
        return res.type("png").sendFile(file, { cacheControl: false, dotfiles: "allow" });
    return res.type("image/svg+xml").send((0, util_1.defaultAvatarSvg)(Number(id)));
});
router.get("/group-avatars/:id", util_2.setCacheControl, async (req, res) => {
    let { id } = req.params;
    id = id.split(".")[0]; // remove .file extension
    const hash = defaultGroupDMAvatarHashMap.get(id);
    if (!hash)
        throw new HTTPError_1.HTTPError("not found", 404);
    const path = (0, node_path_1.join)(__dirname, "..", "..", "..", "assets", "public", `${hash}.png`);
    const file = await getFile(path);
    if (!file)
        throw new HTTPError_1.HTTPError("not found", 404);
    const type = await (0, file_type_1.fileTypeFromBuffer)(file);
    res.set("Content-Type", (0, util_2.safeMediaType)(type?.mime));
    return res.send(file);
});
exports.default = router;
//# sourceMappingURL=embed.js.map