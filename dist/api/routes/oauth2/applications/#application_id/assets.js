"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const HTTPError_1 = require("lambert-server/HTTPError");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const router = (0, express_1.Router)({ mergeParams: true });
const MAX_ASSETS = 300;
const ownedApplication = async (req) => {
    const app = await database_1.Application.findOne({ where: { id: req.params.application_id } });
    if (!app)
        throw util_1.DiscordApiErrors.UNKNOWN_APPLICATION;
    if (app.owner_id !== req.user_id)
        throw util_1.DiscordApiErrors.ACTION_NOT_AUTHORIZED_ON_APPLICATION;
    return app;
};
router.get("/", (0, middlewares_1.route)({}), async (req, res) => {
    const app = await database_1.Application.findOne({
        where: { id: req.params.application_id },
        select: { id: true, assets: true },
    });
    if (!app)
        throw util_1.DiscordApiErrors.UNKNOWN_APPLICATION;
    const activity = await database_1.EmbeddedActivity.findOne({
        where: { application_id: app.id },
        select: { application_id: true, assets: true },
    });
    res.json([...(app.assets ?? []), ...(activity?.assets ?? [])]);
});
router.post("/", (0, middlewares_1.route)({
    requestBody: "ApplicationAssetCreateSchema",
    responses: { 201: {}, 400: { body: "APIErrorResponse" }, 403: { body: "APIErrorResponse" } },
}), async (req, res) => {
    const body = req.body;
    const app = await ownedApplication(req);
    const name = body.name.trim().toLowerCase();
    const assets = app.assets ?? [];
    if (!name)
        throw (0, util_1.FieldErrors)({
            name: { code: "BASE_TYPE_REQUIRED", message: req.t("common:field.BASE_TYPE_REQUIRED") },
        });
    if (assets.length >= MAX_ASSETS)
        throw (0, util_1.FieldErrors)({
            image: { code: "MAX_ASSETS", message: `Applications can have up to ${MAX_ASSETS} assets.` },
        });
    if (assets.some((asset) => asset.name === name))
        throw (0, util_1.FieldErrors)({
            name: { code: "ASSET_NAME_TAKEN", message: "An asset with this name already exists." },
        });
    if (!/^data:image\/(png|jpeg|gif|webp);base64,/.test(body.image))
        throw (0, util_1.FieldErrors)({
            image: { code: "IMAGE_INVALID", message: "Upload a PNG, JPEG, GIF or WebP image." },
        });
    const id = await (0, util_1.handleFile)(`/app-assets/${app.id}`, body.image);
    if (!id)
        throw (0, util_1.FieldErrors)({
            image: { code: "IMAGE_INVALID", message: "Upload a PNG, JPEG, GIF or WebP image." },
        });
    if (assets.some((asset) => asset.id === id))
        throw (0, util_1.FieldErrors)({
            image: {
                code: "ASSET_IMAGE_TAKEN",
                message: "This image is already uploaded as another asset.",
            },
        });
    const asset = { id, name, type: body.type === 2 ? 2 : 1 };
    await database_1.Application.update({ id: app.id }, { assets: [...assets, asset] });
    res.status(201).json(asset);
});
router.delete("/:asset_id", (0, middlewares_1.route)({
    responses: { 204: {}, 403: { body: "APIErrorResponse" }, 404: { body: "APIErrorResponse" } },
}), async (req, res) => {
    const app = await ownedApplication(req);
    const assets = app.assets ?? [];
    const asset = assets.find((entry) => entry.id === req.params.asset_id);
    if (!asset)
        throw new HTTPError_1.HTTPError("Unknown asset", 404);
    await database_1.Application.update({ id: app.id }, { assets: assets.filter((entry) => entry !== asset) });
    await (0, util_1.deleteFile)(`/app-assets/${app.id}/${asset.id}`).catch(() => null);
    res.sendStatus(204);
});
exports.default = router;
//# sourceMappingURL=assets.js.map