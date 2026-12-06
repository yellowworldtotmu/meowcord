"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const tslib_1 = require("tslib");
const express_1 = require("express");
const HTTPError_1 = require("lambert-server/HTTPError");
const multer_1 = tslib_1.__importDefault(require("multer"));
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const schemas_1 = require("@spacebar/schemas");
const stickerAuditKeys = ["name", "description", "tags", "format_type", "available"];
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({
    responses: {
        200: {
            body: "StickersResponse",
        },
        403: {
            body: "APIErrorResponse",
        },
    },
}), async (req, res) => {
    const { guild_id } = req.params;
    await database_1.Member.IsInGuildOrFail(req.user_id, guild_id);
    res.json(await database_1.Sticker.find({ where: { guild_id }, relations: { user: true } }));
});
const MAX_STICKER_BYTES = 512 * 1024;
const stickerUpload = (0, multer_1.default)({
    limits: {
        fileSize: MAX_STICKER_BYTES,
        fields: 10,
        files: 1,
    },
    storage: multer_1.default.memoryStorage(),
}).single("file");
const bodyParser = (req, res, next) => stickerUpload(req, res, (error) => next(error instanceof multer_1.default.MulterError ? new HTTPError_1.HTTPError(`Stickers can be at most ${MAX_STICKER_BYTES / 1024} KiB`, 413) : error));
router.post("/", bodyParser, (0, middlewares_1.route)({
    permission: "MANAGE_EMOJIS_AND_STICKERS",
    requestBody: "ModifyGuildStickerSchema",
    responses: {
        200: {
            body: "Sticker",
        },
        400: {
            body: "APIErrorResponse",
        },
        403: {
            body: "APIErrorResponse",
        },
    },
}), async (req, res) => {
    if (!req.file)
        throw new HTTPError_1.HTTPError("missing file");
    const { guild_id } = req.params;
    const body = req.body;
    const id = util_1.Snowflake.generate();
    const sticker_count = await database_1.Sticker.count({
        where: { guild_id: guild_id },
    });
    const { maxStickers } = util_1.Config.get().limits.guild;
    if (sticker_count >= maxStickers)
        throw util_1.DiscordApiErrors.MAXIMUM_STICKERS.withParams(maxStickers);
    const { content_type } = await (0, util_1.uploadFile)(`/stickers/${id}`, req.file);
    const sticker = await database_1.Sticker.create({
        name: body.name,
        description: body.description,
        tags: body.tags,
        guild_id,
        id,
        type: schemas_1.StickerType.GUILD,
        format_type: getStickerFormat(content_type ?? req.file.mimetype),
        available: true,
        user_id: req.user_id,
    }).save();
    await database_1.AuditLog.log({
        guild_id,
        user_id: req.user_id,
        action_type: schemas_1.AuditLogEvents.STICKER_CREATE,
        target_id: id,
        changes: database_1.AuditLog.diff({}, sticker, stickerAuditKeys),
        reason: req.headers["x-audit-log-reason"],
    });
    await sendStickerUpdateEvent(guild_id);
    res.json(await database_1.Sticker.findOneOrFail({ where: { id }, relations: { user: true } }));
});
function getStickerFormat(mime_type) {
    switch (mime_type) {
        case "image/apng":
            return schemas_1.StickerFormatType.APNG;
        case "application/json":
            return schemas_1.StickerFormatType.LOTTIE;
        case "image/png":
        case "image/webp":
            return schemas_1.StickerFormatType.PNG;
        case "image/gif":
            return schemas_1.StickerFormatType.GIF;
        default:
            throw new HTTPError_1.HTTPError("invalid sticker format: must be png, apng, gif or lottie");
    }
}
router.get("/:sticker_id", (0, middlewares_1.route)({
    responses: {
        200: {
            body: "Sticker",
        },
        403: {
            body: "APIErrorResponse",
        },
    },
}), async (req, res) => {
    const { guild_id, sticker_id } = req.params;
    await database_1.Member.IsInGuildOrFail(req.user_id, guild_id);
    const sticker = await database_1.Sticker.findOne({
        where: { guild_id, id: sticker_id },
        relations: { user: true },
    });
    if (!sticker)
        throw util_1.DiscordApiErrors.UNKNOWN_STICKER;
    res.json(sticker);
});
router.patch("/:sticker_id", (0, middlewares_1.route)({
    requestBody: "ModifyGuildStickerSchema",
    permission: "MANAGE_EMOJIS_AND_STICKERS",
    responses: {
        200: {
            body: "Sticker",
        },
        400: {
            body: "APIErrorResponse",
        },
        403: {
            body: "APIErrorResponse",
        },
    },
}), async (req, res) => {
    const { guild_id, sticker_id } = req.params;
    const body = req.body;
    const sticker = await database_1.Sticker.findOne({
        where: { guild_id, id: sticker_id },
        relations: { user: true },
    });
    if (!sticker)
        throw util_1.DiscordApiErrors.UNKNOWN_STICKER;
    const auditBefore = {
        name: sticker.name,
        description: sticker.description,
        tags: sticker.tags,
    };
    if (body.name !== undefined)
        sticker.name = body.name;
    if (body.description !== undefined)
        sticker.description = body.description;
    if (body.tags !== undefined)
        sticker.tags = body.tags;
    await sticker.save();
    const changes = database_1.AuditLog.diff(auditBefore, sticker, ["name", "description", "tags"]);
    if (changes.length)
        await database_1.AuditLog.log({
            guild_id,
            user_id: req.user_id,
            action_type: schemas_1.AuditLogEvents.STICKER_UPDATE,
            target_id: sticker_id,
            changes,
            reason: req.headers["x-audit-log-reason"],
        });
    await sendStickerUpdateEvent(guild_id);
    return res.json(sticker);
});
async function sendStickerUpdateEvent(guild_id) {
    return (0, util_1.emitEvent)({
        event: "GUILD_STICKERS_UPDATE",
        guild_id: guild_id,
        data: {
            guild_id: guild_id,
            stickers: await database_1.Sticker.find({ where: { guild_id: guild_id } }),
        },
    });
}
router.delete("/:sticker_id", (0, middlewares_1.route)({
    permission: "MANAGE_EMOJIS_AND_STICKERS",
    responses: {
        204: {},
        403: {
            body: "APIErrorResponse",
        },
    },
}), async (req, res) => {
    const { guild_id, sticker_id } = req.params;
    const sticker = await database_1.Sticker.findOne({ where: { guild_id, id: sticker_id } });
    if (!sticker)
        throw util_1.DiscordApiErrors.UNKNOWN_STICKER;
    await database_1.Sticker.delete({ guild_id, id: sticker_id });
    await database_1.AuditLog.log({
        guild_id,
        user_id: req.user_id,
        action_type: schemas_1.AuditLogEvents.STICKER_DELETE,
        target_id: sticker_id,
        changes: database_1.AuditLog.diff(sticker, {}, stickerAuditKeys),
        reason: req.headers["x-audit-log-reason"],
    });
    await (0, util_1.deleteFile)(`/stickers/${sticker_id}`).catch(() => undefined);
    await sendStickerUpdateEvent(guild_id);
    return res.sendStatus(204);
});
exports.default = router;
//# sourceMappingURL=stickers.js.map