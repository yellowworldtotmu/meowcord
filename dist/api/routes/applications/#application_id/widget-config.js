"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const tslib_1 = require("tslib");
const express_1 = require("express");
const image_size_1 = tslib_1.__importDefault(require("image-size"));
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const ApplicationWidgets_1 = require("@spacebar/api/util/handlers/ApplicationWidgets");
const router = (0, express_1.Router)({ mergeParams: true });
const MAX_IMAGE_BYTES = 8 * 1024 * 1024;
const ownedApplication = async (req, manager) => {
    const options = {
        where: { id: req.params.application_id },
        select: { id: true, owner_id: true, widget_config: true, widget_public: true },
    };
    const app = manager ? await manager.findOne(database_1.Application, { ...options, lock: { mode: "pessimistic_write" } }) : await database_1.Application.findOne(options);
    if (!app)
        throw util_1.DiscordApiErrors.UNKNOWN_APPLICATION;
    if (app.owner_id !== req.user_id)
        throw util_1.DiscordApiErrors.ACTION_NOT_AUTHORIZED_ON_APPLICATION;
    return app;
};
const emptyConfig = () => ({
    config_id: util_1.Snowflake.generate(),
    surfaces: {},
    assets: [],
    updated_at: new Date().toISOString(),
});
router.get("/", (0, middlewares_1.route)({ responses: { 200: {}, 403: { body: "APIErrorResponse" } } }), async (req, res) => {
    const app = await ownedApplication(req);
    res.json({ config: app.widget_config ?? null, public: app.widget_public });
});
const assetKeys = (raw, field) => {
    if (raw === undefined)
        return undefined;
    if (!Array.isArray(raw) || raw.length > ApplicationWidgets_1.MAX_WIDGET_ASSETS || raw.some((key) => typeof key !== "string" || !key || key.length > 64))
        throw (0, util_1.FieldErrors)({
            [field]: {
                code: "BASE_TYPE_BAD_LENGTH",
                message: `Provide up to ${ApplicationWidgets_1.MAX_WIDGET_ASSETS} image keys.`,
            },
        });
    return new Set(raw);
};
const removeUnusedFiles = async (id, assets) => {
    if (!assets.length)
        return;
    await database_1.Application.getRepository().manager.transaction(async (manager) => {
        const app = await manager.findOne(database_1.Application, {
            where: { id },
            select: { id: true, widget_config: true },
            lock: { mode: "pessimistic_write" },
        });
        const retained = new Set(app?.widget_config?.assets.map((asset) => asset.asset_id));
        await Promise.all(assets.filter((asset) => !retained.has(asset.asset_id)).map((asset) => (0, util_1.deleteFile)(`/app-assets/${id}/${asset.asset_id}`).catch(() => null)));
    });
};
router.put("/", (0, middlewares_1.route)({
    responses: { 200: {}, 400: { body: "APIErrorResponse" }, 403: { body: "APIErrorResponse" } },
}), async (req, res) => {
    const body = req.body;
    const result = await database_1.Application.getRepository().manager.transaction(async (manager) => {
        const app = await ownedApplication(req, manager);
        const known = assetKeys(body.asset_keys, "asset_keys");
        const retained = assetKeys(body.retained_asset_keys, "retained_asset_keys") ?? new Set();
        const config = app.widget_config ?? emptyConfig();
        const surfaces = (0, ApplicationWidgets_1.parseWidgetSurfaces)(body.surfaces, new Set(config.assets.map((asset) => asset.key)));
        const used = new Set(Object.values(surfaces).flatMap((surface) => Object.values(surface.components).flatMap((component) => Object.values(component.fields)
            .filter((field) => field.value_type === "application_asset")
            .map((field) => field.value))));
        const keep = (key) => used.has(key) || retained.has(key) || (known !== undefined && !known.has(key));
        const kept = config.assets.filter((asset) => keep(asset.key));
        const dropped = config.assets.filter((asset) => !keep(asset.key));
        const next = {
            ...config,
            surfaces,
            assets: kept,
            updated_at: new Date().toISOString(),
        };
        await manager.update(database_1.Application, { id: app.id }, {
            widget_config: next,
            ...(typeof body.public === "boolean" && { widget_public: body.public }),
        });
        return {
            id: app.id,
            dropped,
            config: next,
            public: typeof body.public === "boolean" ? body.public : app.widget_public,
        };
    });
    await removeUnusedFiles(result.id, result.dropped);
    res.json({ config: result.config, public: result.public });
});
router.delete("/", (0, middlewares_1.route)({ responses: { 204: {}, 403: { body: "APIErrorResponse" } } }), async (req, res) => {
    const result = await database_1.Application.getRepository().manager.transaction(async (manager) => {
        const app = await ownedApplication(req, manager);
        await manager.update(database_1.Application, { id: app.id }, { widget_config: null, widget_public: false });
        return { id: app.id, assets: app.widget_config?.assets ?? [] };
    });
    await removeUnusedFiles(result.id, result.assets);
    res.sendStatus(204);
});
router.post("/assets", (0, middlewares_1.route)({
    responses: { 201: {}, 400: { body: "APIErrorResponse" }, 403: { body: "APIErrorResponse" } },
}), async (req, res) => {
    await ownedApplication(req);
    const { image } = req.body;
    const imageError = (message) => (0, util_1.FieldErrors)({ image: { code: "IMAGE_INVALID", message } });
    if (typeof image !== "string" || !/^data:image\/(png|jpeg|gif|webp);base64,/.test(image))
        throw imageError("Upload a PNG, JPEG, GIF or WebP image.");
    const buffer = Buffer.from(image.slice(image.indexOf(",") + 1), "base64");
    if (buffer.length > MAX_IMAGE_BYTES)
        throw imageError("Images can be up to 8 MB.");
    let dimensions;
    try {
        dimensions = (0, image_size_1.default)(buffer);
    }
    catch {
        throw imageError("This image couldn't be read.");
    }
    if (!dimensions.width || !dimensions.height)
        throw imageError("This image couldn't be read.");
    const asset = await database_1.Application.getRepository().manager.transaction(async (manager) => {
        const app = await ownedApplication(req, manager);
        const config = app.widget_config ?? emptyConfig();
        if (config.assets.length >= ApplicationWidgets_1.MAX_WIDGET_ASSETS)
            throw imageError(`A widget can have up to ${ApplicationWidgets_1.MAX_WIDGET_ASSETS} images. Save your widget to free up replaced ones.`);
        const id = await (0, util_1.handleFile)(`/app-assets/${app.id}`, image);
        if (!id)
            throw imageError("Upload a PNG, JPEG, GIF or WebP image.");
        const existing = config.assets.find((asset) => asset.asset_id === id);
        const asset = existing ?? {
            key: id,
            asset_id: id,
            width: dimensions.width,
            height: dimensions.height,
            is_animated: id.startsWith("a_"),
            updated_at: new Date().toISOString(),
        };
        if (!existing)
            await manager.update(database_1.Application, { id: app.id }, { widget_config: { ...config, assets: [...config.assets, asset] } });
        return asset;
    });
    res.status(201).json(asset);
});
exports.default = router;
//# sourceMappingURL=widget-config.js.map