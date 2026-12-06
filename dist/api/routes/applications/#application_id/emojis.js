"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({
    responses: {
        200: {
            body: "ApplicationsEmojisResponse",
        },
        403: {
            body: "APIErrorResponse",
        },
    },
}), async (req, res) => {
    const { application_id } = req.params;
    const app = await database_1.Application.findOne({ where: { id: application_id } });
    if (!app)
        throw util_1.DiscordApiErrors.UNKNOWN_APPLICATION;
    if (req.user_id != app?.id && req.user_id != app?.owner_id)
        throw util_1.DiscordApiErrors.ACTION_NOT_AUTHORIZED_ON_APPLICATION;
    const emojis = await database_1.Emoji.find({
        where: { application_id: application_id },
        relations: { user: true },
    });
    return res.json({ items: emojis });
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
    const { application_id, emoji_id } = req.params;
    const app = await database_1.Application.findOne({ where: { id: application_id } });
    if (!app)
        throw util_1.DiscordApiErrors.UNKNOWN_APPLICATION;
    if (req.user_id != app?.id && req.user_id != app?.owner_id)
        throw util_1.DiscordApiErrors.ACTION_NOT_AUTHORIZED_ON_APPLICATION;
    const emoji = await database_1.Emoji.findOne({
        where: { application_id: application_id, id: emoji_id },
        relations: { user: true },
    });
    if (!emoji)
        throw util_1.DiscordApiErrors.UNKNOWN_EMOJI;
    return res.json(emoji);
});
router.post("/", (0, middlewares_1.route)({
    requestBody: "EmojiCreateSchema",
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
    const { application_id } = req.params;
    const body = req.body;
    const app = await database_1.Application.findOne({ where: { id: application_id } });
    if (!app)
        throw util_1.DiscordApiErrors.UNKNOWN_APPLICATION;
    if (req.user_id != app?.id && req.user_id != app?.owner_id)
        throw util_1.DiscordApiErrors.ACTION_NOT_AUTHORIZED_ON_APPLICATION;
    const id = util_1.Snowflake.generate();
    const emoji_count = await database_1.Emoji.count({
        where: { application_id: application_id },
    });
    const { maxEmojis } = util_1.Config.get().limits.application;
    if (emoji_count >= maxEmojis)
        throw util_1.DiscordApiErrors.MAXIMUM_NUMBER_OF_EMOJIS_REACHED.withParams(maxEmojis);
    if (body.require_colons == null)
        body.require_colons = true;
    if (body.name?.includes("-"))
        body.name = body.name?.replaceAll("-", ""); // Dashes are invalid apparently
    const user = req.user;
    await (0, util_1.handleFile)(`/emojis/${id}`, body.image);
    const mimeType = body.image.split(":")[1].split(";")[0];
    const emoji = await database_1.Emoji.create({
        id: id,
        application_id: application_id,
        name: body.name,
        require_colons: body.require_colons ?? undefined, // schema allows nulls, db does not
        user: user,
        managed: false,
        animated: mimeType == "image/gif" || mimeType == "image/apng" || mimeType == "video/webm",
        available: true,
        roles: [],
    }).save();
    return res.status(201).json(emoji);
});
router.patch("/:emoji_id", (0, middlewares_1.route)({
    requestBody: "ApplicationEmojiModifySchema",
    responses: {
        200: {
            body: "Emoji",
        },
        403: {
            body: "APIErrorResponse",
        },
    },
}), async (req, res) => {
    const { emoji_id, application_id } = req.params;
    const body = req.body;
    const app = await database_1.Application.findOne({ where: { id: application_id } });
    if (!app)
        throw util_1.DiscordApiErrors.UNKNOWN_APPLICATION;
    if (req.user_id != app?.id && req.user_id != app?.owner_id)
        throw util_1.DiscordApiErrors.ACTION_NOT_AUTHORIZED_ON_APPLICATION;
    if (body.name?.includes("-"))
        body.name = body.name?.replaceAll("-", ""); // Dashes are invalid apparently
    const oldEmoji = await database_1.Emoji.findOne({
        where: { id: emoji_id, application_id: application_id },
    });
    if (!oldEmoji)
        throw util_1.DiscordApiErrors.UNKNOWN_EMOJI;
    const emoji = await database_1.Emoji.create({
        ...body,
        id: emoji_id,
        application_id: application_id,
    }).save();
    return res.json(emoji);
});
router.delete("/:emoji_id", (0, middlewares_1.route)({
    responses: {
        204: {},
        403: {
            body: "APIErrorResponse",
        },
    },
}), async (req, res) => {
    const { emoji_id, application_id } = req.params;
    const app = await database_1.Application.findOne({ where: { id: application_id } });
    if (!app)
        throw util_1.DiscordApiErrors.UNKNOWN_APPLICATION;
    if (req.user_id != app?.id && req.user_id != app?.owner_id)
        throw util_1.DiscordApiErrors.ACTION_NOT_AUTHORIZED_ON_APPLICATION;
    if (!(await database_1.Emoji.existsBy({ id: emoji_id, application_id })))
        throw util_1.DiscordApiErrors.UNKNOWN_EMOJI;
    await database_1.Emoji.delete({
        id: emoji_id,
        application_id: application_id,
    });
    res.sendStatus(204);
});
exports.default = router;
//# sourceMappingURL=emojis.js.map