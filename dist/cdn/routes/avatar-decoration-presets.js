"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const file_type_1 = require("file-type");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const util_2 = require("../util");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/:avatar_decoration_data_asset", util_2.setCacheControl, async (req, res) => {
    const { avatar_decoration_data_asset } = req.params;
    const path = `avatar-decoration-presets/${avatar_decoration_data_asset}`;
    const file = await util_2.storage.get(path);
    const steam = file ? undefined : (0, util_1.steamFrameByAsset)(avatar_decoration_data_asset);
    if (steam) {
        const slot = req.query.passthrough === "false" ? "static" : "animated";
        const art = await (0, util_2.fetchUpstreamAsset)(`steam-frames/${steam.asset}/${slot}`, (0, util_1.steamFrameArtUrl)(steam, slot));
        if (!art)
            return (0, util_2.setCacheControlNotFound)(req, res);
        res.set("Content-Type", (0, util_2.safeMediaType)((await (0, file_type_1.fileTypeFromBuffer)(art))?.mime));
        return res.send(art);
    }
    if (!file) {
        if (await tryReturnFromCollectiblesShop(req, res, avatar_decoration_data_asset))
            return;
        const [asset] = avatar_decoration_data_asset.split(".");
        if (!/^(a_)?[0-9a-f]{32}$/.test(asset))
            return (0, util_2.setCacheControlNotFound)(req, res);
        const passthrough = req.query.passthrough !== "false";
        const upstream = await (0, util_2.fetchUpstreamAsset)(`avatar-decoration-presets-upstream/${asset}${passthrough ? "" : "-static"}`, `https://cdn.discordapp.com/avatar-decoration-presets/${asset}.png?size=240&passthrough=${passthrough}`);
        if (!upstream)
            return (0, util_2.setCacheControlNotFound)(req, res);
        res.set("Content-Type", (await (0, file_type_1.fileTypeFromBuffer)(upstream))?.mime ?? "image/png");
        return res.send(upstream);
    }
    const type = await (0, file_type_1.fileTypeFromBuffer)(file);
    res.set("Content-Type", (0, util_2.safeMediaType)(type?.mime));
    return res.send(file);
});
async function tryReturnFromCollectiblesShop(req, res, avatar_decoration_data_asset) {
    const coll = await database_1.AvatarDecoration.findOne({ where: { asset: avatar_decoration_data_asset } });
    if (!coll)
        return false;
    const basePath = `collectibles-shop/${coll.id}`;
    let file;
    if (await util_2.storage.exists(basePath + "/animated")) {
        file = await util_2.storage.get(basePath + "/animated");
    }
    else if (await util_2.storage.exists(basePath + "/static")) {
        file = await util_2.storage.get(basePath + "/static");
    }
    else
        return false;
    const type = await (0, file_type_1.fileTypeFromBuffer)(file);
    res.set("Content-Type", (0, util_2.safeMediaType)(type?.mime));
    res.send(file);
    return true;
}
exports.default = router;
//# sourceMappingURL=avatar-decoration-presets.js.map