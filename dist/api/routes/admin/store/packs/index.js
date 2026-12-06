"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const HTTPError_1 = require("lambert-server/HTTPError");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const util_2 = require("@spacebar/api/util");
const router = (0, express_1.Router)({ mergeParams: true });
router.post("/", (0, middlewares_1.route)({
    right: "OPERATOR",
    spacebarOnly: true,
    requestBody: "AdminStorePackCreateSchema",
    description: "Add a pack to the store",
}), async (req, res) => {
    const body = req.body;
    const pack = database_1.StorePack.create({
        name: body.name.trim(),
        summary: body.summary?.trim() ?? "",
        position: body.position ?? 0,
    });
    if (!pack.name)
        throw new HTTPError_1.HTTPError("A pack needs a name", 400);
    if (body.banner_data)
        pack.banner_hash = (await (0, util_2.uploadStoreArt)(`${pack.id}/banner`, body.banner_data, "banner_data")).hash;
    if (body.logo_data)
        pack.logo_hash = (await (0, util_2.uploadStoreArt)(`${pack.id}/logo`, body.logo_data, "logo_data")).hash;
    await pack.save();
    util_1.Collectibles.reload();
    res.status(201).json((0, util_2.serializeStorePack)(pack));
});
exports.default = router;
//# sourceMappingURL=index.js.map