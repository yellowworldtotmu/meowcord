"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const HTTPError_1 = require("lambert-server/HTTPError");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const util_2 = require("@spacebar/api/util");
const router = (0, express_1.Router)({ mergeParams: true });
const findPack = (req) => database_1.StorePack.findOneOrFail({ where: { id: req.params.pack_id } });
router.patch("/", (0, middlewares_1.route)({
    right: "OPERATOR",
    spacebarOnly: true,
    requestBody: "AdminStorePackUpdateSchema",
    description: "Change a store pack's name, summary, art or position",
}), async (req, res) => {
    const body = req.body;
    const pack = await findPack(req);
    if (body.name !== undefined) {
        if (!body.name.trim())
            throw new HTTPError_1.HTTPError("A pack needs a name", 400);
        pack.name = body.name.trim();
    }
    if (body.summary !== undefined)
        pack.summary = body.summary.trim();
    if (body.position !== undefined)
        pack.position = body.position;
    for (const slot of ["banner", "logo"]) {
        const data = body[`${slot}_data`];
        if (data === undefined)
            continue;
        if (data === null) {
            await (0, util_2.deleteStoreArt)(`${pack.id}/${slot}`);
            pack[`${slot}_hash`] = null;
        }
        else
            pack[`${slot}_hash`] = (await (0, util_2.uploadStoreArt)(`${pack.id}/${slot}`, data, `${slot}_data`)).hash;
    }
    await pack.save();
    util_1.Collectibles.reload();
    res.json((0, util_2.serializeStorePack)(pack, await database_1.StoreItem.find({ where: { pack_id: pack.id } })));
});
router.delete("/", (0, middlewares_1.route)({
    right: "OPERATOR",
    spacebarOnly: true,
    description: "Delete a store pack and its items; people who have them stop seeing them on profiles",
    responses: { 204: {} },
}), async (req, res) => {
    const pack = await findPack(req);
    const items = await database_1.StorePack.getRepository().manager.transaction(async (manager) => {
        await manager.findOneOrFail(database_1.StorePack, {
            where: { id: pack.id },
            lock: { mode: "pessimistic_write" },
        });
        const items = await manager
            .getRepository(database_1.StoreItem)
            .createQueryBuilder("item")
            .where("item.pack_id = :pack_id", { pack_id: pack.id })
            .setLock("pessimistic_write")
            .getMany();
        await (0, util_2.clearStoreSelections)(manager, items.map((item) => item.id));
        await manager.delete(database_1.StorePack, { id: pack.id });
        return items;
    });
    util_1.Collectibles.reload();
    await (0, util_2.deleteStorePackArt)(pack, items);
    res.sendStatus(204);
});
exports.default = router;
//# sourceMappingURL=index.js.map