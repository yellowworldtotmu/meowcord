"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const HTTPError_1 = require("lambert-server/HTTPError");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const schemas_1 = require("@spacebar/schemas");
const router = (0, express_1.Router)({ mergeParams: true });
const normalizeName = (name) => {
    if (name === undefined)
        return undefined;
    const cleaned = name.replace(/[^A-Za-z0-9_]/g, "");
    if (cleaned.length < 2 || cleaned.length > 32)
        throw (0, util_1.FieldErrors)({
            name: {
                code: "BASE_TYPE_BAD_LENGTH",
                message: "Must be between 2 and 32 in length and contain only letters, numbers and underscores.",
            },
        });
    return cleaned;
};
const emitEmojisUpdate = async (guild_id) => (0, util_1.emitEvent)({
    event: "GUILD_EMOJIS_UPDATE",
    guild_id,
    data: {
        guild_id,
        emojis: await database_1.Emoji.find({ where: { guild_id } }),
    },
});
router.get("/", (0, middlewares_1.route)({
    responses: {
        200: {
            body: "EmojisResponse",
        },
        403: {
            body: "APIErrorResponse",
        },
    },
}), async (req, res) => {
    const { guild_id } = req.params;
    await database_1.Member.IsInGuildOrFail(req.user_id, guild_id);
    const emojis = await database_1.Emoji.find({
        where: { guild_id: guild_id },
        relations: { user: true },
    });
    return res.json(emojis);
});
router.get("/:emoji_id", (0, middlewares_1.route)({
    responses: {
        200: {
            body: "Emoji",
        },
        403: {
            body: "APIErrorResponse",
        },
        404: {
            body: "APIErrorResponse",
        },
    },
}), async (req, res) => {
    const { guild_id, emoji_id } = req.params;
    await database_1.Member.IsInGuildOrFail(req.user_id, guild_id);
    const emoji = await database_1.Emoji.findOne({
        where: { guild_id: guild_id, id: emoji_id },
        relations: { user: true },
    });
    if (!emoji)
        throw util_1.DiscordApiErrors.UNKNOWN_EMOJI;
    return res.json(emoji);
});
router.post("/", (0, middlewares_1.route)({
    requestBody: "EmojiCreateSchema",
    permission: "MANAGE_EMOJIS_AND_STICKERS",
    responses: {
        201: {
            body: "Emoji",
        },
        403: {
            body: "APIErrorResponse",
        },
        404: {
            body: "APIErrorResponse",
        },
    },
}), async (req, res) => {
    const { guild_id } = req.params;
    const body = req.body;
    const id = util_1.Snowflake.generate();
    const emoji_count = await database_1.Emoji.count({
        where: { guild_id: guild_id },
    });
    const { maxEmojis } = util_1.Config.get().limits.guild;
    if (emoji_count >= maxEmojis)
        throw util_1.DiscordApiErrors.MAXIMUM_NUMBER_OF_EMOJIS_REACHED.withParams(maxEmojis);
    const name = normalizeName(body.name ?? "emoji");
    if (!body.image?.startsWith("data:"))
        throw (0, util_1.FieldErrors)({ image: { code: "BINARY_TYPE_MAX_SIZE", message: "Invalid image data" } });
    const hash = await (0, util_1.handleFile)(`/emojis/${id}`, body.image);
    if (!hash)
        throw new HTTPError_1.HTTPError("Invalid image data", 400);
    await database_1.Emoji.create({
        id: id,
        guild_id: guild_id,
        name,
        require_colons: body.require_colons ?? true,
        user: req.user,
        managed: false,
        animated: hash.startsWith("a_"),
        available: true,
        roles: body.roles ?? [],
    }).save();
    await database_1.AuditLog.log({
        guild_id,
        user_id: req.user_id,
        action_type: schemas_1.AuditLogEvents.EMOJI_CREATE,
        target_id: id,
        changes: database_1.AuditLog.diff({}, { name }, ["name"]),
        reason: req.headers["x-audit-log-reason"],
    });
    await emitEmojisUpdate(guild_id);
    return res.status(201).json(await database_1.Emoji.findOneOrFail({ where: { id }, relations: { user: true } }));
});
router.patch("/:emoji_id", (0, middlewares_1.route)({
    requestBody: "EmojiModifySchema",
    permission: "MANAGE_EMOJIS_AND_STICKERS",
    responses: {
        200: {
            body: "Emoji",
        },
        403: {
            body: "APIErrorResponse",
        },
    },
}), async (req, res) => {
    const { emoji_id, guild_id } = req.params;
    const body = req.body;
    const emoji = await database_1.Emoji.findOne({
        where: { guild_id: guild_id, id: emoji_id },
        relations: { user: true },
    });
    if (!emoji)
        throw util_1.DiscordApiErrors.UNKNOWN_EMOJI;
    const auditBefore = { name: emoji.name, roles: emoji.roles };
    if (body.name !== undefined)
        emoji.name = normalizeName(body.name);
    if (body.roles !== undefined)
        emoji.roles = body.roles ?? [];
    await emoji.save();
    const changes = database_1.AuditLog.diff(auditBefore, emoji, ["name", "roles"]);
    if (changes.length)
        await database_1.AuditLog.log({
            guild_id,
            user_id: req.user_id,
            action_type: schemas_1.AuditLogEvents.EMOJI_UPDATE,
            target_id: emoji_id,
            changes,
            reason: req.headers["x-audit-log-reason"],
        });
    await emitEmojisUpdate(guild_id);
    return res.json(emoji);
});
router.delete("/:emoji_id", (0, middlewares_1.route)({
    permission: "MANAGE_EMOJIS_AND_STICKERS",
    responses: {
        204: {},
        403: {
            body: "APIErrorResponse",
        },
    },
}), async (req, res) => {
    const { emoji_id, guild_id } = req.params;
    const emoji = await database_1.Emoji.findOne({ where: { id: emoji_id, guild_id } });
    if (!emoji)
        throw util_1.DiscordApiErrors.UNKNOWN_EMOJI;
    await database_1.Emoji.delete({ id: emoji_id, guild_id });
    await database_1.AuditLog.log({
        guild_id,
        user_id: req.user_id,
        action_type: schemas_1.AuditLogEvents.EMOJI_DELETE,
        target_id: emoji_id,
        changes: database_1.AuditLog.diff(emoji, {}, ["name"]),
        reason: req.headers["x-audit-log-reason"],
    });
    await (0, util_1.deleteFile)(`/emojis/${emoji_id}`).catch(() => undefined);
    await emitEmojisUpdate(guild_id);
    res.sendStatus(204);
});
exports.default = router;
//# sourceMappingURL=emojis.js.map