"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const HTTPError_1 = require("lambert-server/HTTPError");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const util_2 = require("@spacebar/api/util");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({
    right: "OPERATOR",
    spacebarOnly: true,
    description: "Every sticker pack with its stickers, in the order the sticker picker shows them",
}), async (req, res) => {
    await (0, util_2.ensureStandardStickerPacks)();
    res.json({
        packs: (await (0, util_2.findStickerPacks)()).map(util_2.serializeAdminStickerPack),
        import_enabled: util_1.Config.get().externalRequests.discordStickerPacks,
        limits: util_2.STICKER_PACK_LIMITS,
    });
});
router.post("/", (0, middlewares_1.route)({
    right: "OPERATOR",
    spacebarOnly: true,
    requestBody: "AdminStickerPackCreateSchema",
    description: "Create a sticker pack; it reaches the sticker picker once it has a sticker and is not hidden",
}), async (req, res) => {
    const body = req.body;
    const name = body.name.trim();
    if (!name)
        throw new HTTPError_1.HTTPError("A pack needs a name", 400);
    if ((await database_1.StickerPack.count()) >= util_2.STICKER_PACK_LIMITS.packs)
        throw new HTTPError_1.HTTPError(`An instance holds up to ${util_2.STICKER_PACK_LIMITS.packs} sticker packs`, 400);
    const pack = await database_1.StickerPack.create({
        name,
        description: body.description?.trim() || undefined,
        position: body.position ?? 0,
        hidden: body.hidden ?? false,
    }).save();
    res.status(201).json((0, util_2.serializeAdminStickerPack)(pack));
});
exports.default = router;
//# sourceMappingURL=index.js.map