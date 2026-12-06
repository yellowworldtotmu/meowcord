"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const HTTPError_1 = require("lambert-server/HTTPError");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const util_2 = require("@spacebar/api/util");
const router = (0, express_1.Router)({ mergeParams: true });
router.patch("/", (0, middlewares_1.route)({
    right: "OPERATOR",
    spacebarOnly: true,
    requestBody: "AdminStoreBuiltinPackUpdateSchema",
    description: "Customize a mirrored pack locally, change visibility or restore its original metadata and artwork",
}), async (req, res) => {
    const body = req.body;
    const sku_id = req.params.sku_id;
    if (!(await util_1.Collectibles.builtinCategories()).some((category) => category.sku_id === sku_id))
        throw new HTTPError_1.HTTPError("Unknown pack", 404);
    const existing = await database_1.StoreHiddenPack.findOneBy({ sku_id });
    const hidden = body.hidden ?? existing?.hidden ?? false;
    const metadata = body.reset ? {} : { ...(existing?.customization ?? {}) };
    for (const field of ["name", "summary"]) {
        const value = body[field];
        if (value === undefined)
            continue;
        if (value === null)
            delete metadata[field];
        else {
            if (field === "name" && !value.trim())
                throw new HTTPError_1.HTTPError("A pack needs a name", 400);
            metadata[field] = value.trim();
        }
    }
    if (body.position !== undefined) {
        if (body.position === null)
            delete metadata.position;
        else {
            if (!Number.isInteger(body.position) || body.position < -2147483648 || body.position > 2147483647)
                throw new HTTPError_1.HTTPError("position must be a 32-bit integer", 400);
            metadata.position = body.position;
        }
    }
    if (body.reset)
        for (const slot of ["banner", "logo"])
            await (0, util_2.deleteStoreArt)(`builtin/${sku_id}/${slot}`);
    for (const slot of ["banner", "logo"]) {
        const data = body[`${slot}_data`];
        if (data === undefined)
            continue;
        const path = `builtin/${sku_id}/${slot}`;
        if (data === null) {
            await (0, util_2.deleteStoreArt)(path);
            delete metadata[`${slot}_hash`];
        }
        else
            metadata[`${slot}_hash`] = (await (0, util_2.uploadStoreArt)(path, data, `${slot}_data`)).hash;
    }
    if (hidden || Object.keys(metadata).length)
        await database_1.StoreHiddenPack.upsert({ sku_id, hidden, customization: metadata }, ["sku_id"]);
    else
        await database_1.StoreHiddenPack.delete({ sku_id });
    util_1.Collectibles.reload();
    const category = (await util_1.Collectibles.builtinCategories()).find((pack) => pack.sku_id === sku_id);
    res.json({
        sku_id,
        hidden,
        name: category.name,
        summary: category.summary ?? "",
        position: category.position ?? 0,
        banner: category.catalog_banner_url ?? category.hero_banner_url ?? null,
        logo: category.logo_url ?? null,
        customized: Object.keys(metadata).length > 0,
    });
});
exports.default = router;
//# sourceMappingURL=#sku_id.js.map