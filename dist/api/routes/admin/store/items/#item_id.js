"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const HTTPError_1 = require("lambert-server/HTTPError");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const util_2 = require("@spacebar/api/util");
const router = (0, express_1.Router)({ mergeParams: true });
const findItem = (req) => database_1.StoreItem.findOneOrFail({ where: { id: req.params.item_id } });
router.patch("/", (0, middlewares_1.route)({
    right: "OPERATOR",
    spacebarOnly: true,
    requestBody: "AdminStoreItemUpdateSchema",
    description: "Change a store item's details or art, or move it to another custom pack",
}), async (req, res) => {
    const body = req.body;
    const item = await findItem(req);
    if (body.pack_id !== undefined && body.pack_id !== item.pack_id) {
        if (typeof body.pack_id !== "string" || !/^\d{1,20}$/.test(body.pack_id) || BigInt(body.pack_id) > 9223372036854775807n)
            throw new HTTPError_1.HTTPError("pack_id must be a valid custom pack id", 400);
        const destinationId = BigInt(body.pack_id).toString();
        if (destinationId !== item.pack_id && !(await database_1.StorePack.existsBy({ id: destinationId })))
            throw new HTTPError_1.HTTPError("The destination custom pack does not exist", 404);
        item.pack_id = destinationId;
    }
    if (body.name !== undefined) {
        if (!body.name.trim())
            throw new HTTPError_1.HTTPError("An item needs a name", 400);
        item.name = body.name.trim();
    }
    if (body.summary !== undefined)
        item.summary = body.summary.trim();
    if (body.label !== undefined)
        item.label = body.label.trim();
    if (body.position !== undefined)
        item.position = body.position;
    (0, util_2.applyStoreItemSettings)(item, body);
    // removing the main art would take the item out of the shop and off everyone's profile
    (0, util_2.assertKeepsMainArt)(item, body.art);
    await (0, util_2.applyStoreArt)(item, body.art);
    item.data = { ...item.data };
    await item.save();
    util_1.Collectibles.reload();
    res.json((0, util_2.serializeStoreItem)(item));
});
router.delete("/", (0, middlewares_1.route)({
    right: "OPERATOR",
    spacebarOnly: true,
    description: "Delete a store item; people who have it stop seeing it on profiles",
    responses: { 204: {} },
}), async (req, res) => {
    const item = await findItem(req);
    await database_1.StoreItem.getRepository().manager.transaction(async (manager) => {
        await manager.findOneOrFail(database_1.StoreItem, {
            where: { id: item.id },
            lock: { mode: "pessimistic_write" },
        });
        await (0, util_2.clearStoreSelections)(manager, [item.id]);
        await manager.delete(database_1.StoreItem, { id: item.id });
    });
    util_1.Collectibles.reload();
    await (0, util_2.deleteAllStoreArt)(item);
    res.sendStatus(204);
});
exports.default = router;
//# sourceMappingURL=#item_id.js.map