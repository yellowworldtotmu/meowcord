"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const HTTPError_1 = require("lambert-server/HTTPError");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const schemas_1 = require("@spacebar/schemas");
const util_2 = require("@spacebar/api/util");
const router = (0, express_1.Router)({ mergeParams: true });
async function findSticker(req) {
    const pack_id = await (0, util_2.knownStickerPackId)(req.params.pack_id);
    const id = req.params.sticker_id;
    const sticker = (0, util_2.isStickerId)(id) ? await database_1.Sticker.findOne({ where: { id, pack_id } }) : null;
    if (!sticker)
        throw new HTTPError_1.HTTPError("Unknown sticker", 404);
    return sticker;
}
router.post("/", (0, middlewares_1.route)({
    right: "OPERATOR",
    spacebarOnly: true,
    requestBody: "AdminStickerCreateSchema",
    description: "Add a sticker to a pack from a PNG, APNG, GIF, WebP or Lottie JSON file",
}), async (req, res) => {
    const body = req.body;
    const pack_id = await (0, util_2.knownStickerPackId)(req.params.pack_id);
    const name = (0, util_2.stickerName)(body.name);
    await (0, util_2.assertStickerPackHasRoom)(pack_id);
    const id = util_1.Snowflake.generate();
    const format_type = await (0, util_2.uploadStickerArt)(id, body.file_data);
    await database_1.Sticker.create({
        id,
        pack_id,
        name,
        description: body.description?.trim() || undefined,
        tags: body.tags?.trim() ?? "",
        type: schemas_1.StickerType.STANDARD,
        format_type,
        available: true,
        pack_upload: true,
        sort_value: body.sort_value ?? (await (0, util_2.nextStickerSortValue)(pack_id)),
    })
        .save()
        .catch(async (error) => {
        await (0, util_2.deleteStickerArt)([id]);
        throw error;
    });
    res.status(201).json((0, util_2.serializeAdminSticker)(await database_1.Sticker.findOneOrFail({ where: { id } })));
});
router.patch("/:sticker_id", (0, middlewares_1.route)({
    right: "OPERATOR",
    spacebarOnly: true,
    requestBody: "AdminStickerUpdateSchema",
    description: "Change a pack sticker's details, order or artwork, or move it to another pack",
}), async (req, res) => {
    const body = req.body;
    const sticker = await findSticker(req);
    const changes = {};
    if (body.name !== undefined)
        changes.name = (0, util_2.stickerName)(body.name);
    if (body.description !== undefined)
        changes.description = body.description.trim() || null;
    if (body.tags !== undefined)
        changes.tags = body.tags.trim();
    if (body.sort_value !== undefined)
        changes.sort_value = body.sort_value;
    const moving = body.pack_id !== undefined && body.pack_id !== sticker.pack_id;
    if (moving) {
        if (!(0, util_2.isStickerId)(body.pack_id))
            throw new HTTPError_1.HTTPError("pack_id must be a sticker pack id", 400);
        if (!(await database_1.StickerPack.existsBy({ id: body.pack_id })))
            throw new HTTPError_1.HTTPError("The destination pack does not exist", 404);
        await (0, util_2.assertStickerPackHasRoom)(body.pack_id);
        changes.pack_id = body.pack_id;
        if (body.sort_value === undefined)
            changes.sort_value = await (0, util_2.nextStickerSortValue)(body.pack_id);
    }
    if (body.file_data !== undefined)
        changes.format_type = await (0, util_2.uploadStickerArt)(sticker.id, body.file_data);
    await database_1.Sticker.getRepository().manager.transaction(async (manager) => {
        if (moving)
            await (0, util_2.clearStickerPackCover)(manager, sticker.id);
        if (Object.keys(changes).length)
            await manager.update(database_1.Sticker, { id: sticker.id }, changes);
    });
    res.json((0, util_2.serializeAdminSticker)(await database_1.Sticker.findOneOrFail({ where: { id: sticker.id } })));
});
router.delete("/:sticker_id", (0, middlewares_1.route)({
    right: "OPERATOR",
    spacebarOnly: true,
    description: "Delete a pack sticker and its artwork; messages that used it lose the sticker",
    responses: { 204: {} },
}), async (req, res) => {
    const sticker = await findSticker(req);
    await database_1.Sticker.getRepository().manager.transaction(async (manager) => {
        await (0, util_2.clearStickerPackCover)(manager, sticker.id);
        await manager.delete(database_1.Sticker, { id: sticker.id });
    });
    await (0, util_2.deleteStickerArt)([sticker.id]);
    res.sendStatus(204);
});
exports.default = router;
//# sourceMappingURL=stickers.js.map