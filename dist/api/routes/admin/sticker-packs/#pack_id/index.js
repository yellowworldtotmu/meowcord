"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const HTTPError_1 = require("lambert-server/HTTPError");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/api/util");
const router = (0, express_1.Router)({ mergeParams: true });
router.patch("/", (0, middlewares_1.route)({
    right: "OPERATOR",
    spacebarOnly: true,
    requestBody: "AdminStickerPackUpdateSchema",
    description: "Change a sticker pack's name, description, order, visibility or cover sticker",
}), async (req, res) => {
    const body = req.body;
    const id = await (0, util_1.knownStickerPackId)(req.params.pack_id);
    const changes = {};
    if (body.name !== undefined) {
        if (!body.name.trim())
            throw new HTTPError_1.HTTPError("A pack needs a name", 400);
        changes.name = body.name.trim();
    }
    if (body.description !== undefined)
        changes.description = body.description.trim() || null;
    if (body.position !== undefined)
        changes.position = body.position;
    if (body.hidden !== undefined)
        changes.hidden = body.hidden;
    if (body.cover_sticker_id === null)
        Object.assign(changes, util_1.STICKER_PACK_COVER_CLEARED);
    else if (body.cover_sticker_id !== undefined) {
        if (!(0, util_1.isStickerId)(body.cover_sticker_id) || !(await database_1.Sticker.existsBy({ id: body.cover_sticker_id, pack_id: id })))
            throw new HTTPError_1.HTTPError("The cover has to be a sticker in this pack", 400);
        Object.assign(changes, { cover_sticker_id: body.cover_sticker_id, cover_sticker: { id: body.cover_sticker_id } });
    }
    if (Object.keys(changes).length)
        await database_1.StickerPack.update({ id }, changes);
    res.json((0, util_1.serializeAdminStickerPack)((await (0, util_1.findStickerPack)(id))));
});
router.delete("/", (0, middlewares_1.route)({
    right: "OPERATOR",
    spacebarOnly: true,
    description: "Delete a sticker pack with its stickers and their artwork; messages that used them lose the sticker",
    responses: { 204: {} },
}), async (req, res) => {
    const id = await (0, util_1.knownStickerPackId)(req.params.pack_id);
    const stickerIds = await database_1.StickerPack.getRepository().manager.transaction(async (manager) => {
        const stickers = await manager.find(database_1.Sticker, { where: { pack_id: id }, select: { id: true } });
        await manager.update(database_1.StickerPack, { id }, util_1.STICKER_PACK_COVER_CLEARED);
        await manager.delete(database_1.Sticker, { pack_id: id });
        await manager.delete(database_1.StickerPack, { id });
        return stickers.map((sticker) => sticker.id);
    });
    await (0, util_1.deleteStickerArt)(stickerIds);
    res.sendStatus(204);
});
exports.default = router;
//# sourceMappingURL=index.js.map