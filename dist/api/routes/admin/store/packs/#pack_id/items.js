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
    requestBody: "AdminStoreItemCreateSchema",
    description: "Add an avatar decoration, profile effect, nameplate or profile frame to a store pack",
}), async (req, res) => {
    const body = req.body;
    const pack = await database_1.StorePack.findOneOrFail({ where: { id: req.params.pack_id } });
    const item = database_1.StoreItem.create({
        pack_id: pack.id,
        type: body.type,
        name: body.name.trim(),
        summary: body.summary?.trim() ?? "",
        label: body.label?.trim() ?? "",
        position: body.position ?? 0,
        data: {},
    });
    if (!item.name)
        throw new HTTPError_1.HTTPError("An item needs a name", 400);
    (0, util_2.applyStoreItemSettings)(item, body);
    await (0, util_2.applyStoreArt)(item, body.art);
    if (!(0, util_2.storeItemComplete)(item)) {
        await (0, util_2.deleteAllStoreArt)(item);
        throw new HTTPError_1.HTTPError("This item is missing its main art, see the art field for what each type needs", 400);
    }
    await item.save();
    util_1.Collectibles.reload();
    res.status(201).json((0, util_2.serializeStoreItem)(item));
});
exports.default = router;
//# sourceMappingURL=items.js.map