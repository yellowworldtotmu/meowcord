"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const HTTPError_1 = require("lambert-server/HTTPError");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const MAX_FORUM_TAGS = 20;
const router = (0, express_1.Router)({ mergeParams: true });
router.post("/", (0, middlewares_1.route)({
    requestBody: "TagCreateSchema",
    permission: "MANAGE_CHANNELS",
    responses: {
        200: {
            body: "Channel",
        },
        404: {},
    },
}), async (req, res) => {
    const body = req.body;
    const { channel_id } = req.params;
    const channel = await database_1.Channel.findOneOrFail({
        where: { id: channel_id },
        relations: { available_tags: true },
    });
    if (!channel.isForum())
        throw new Error("is not thread only channel");
    if ((channel.available_tags?.length ?? 0) >= MAX_FORUM_TAGS)
        throw (0, util_1.FieldErrors)({ available_tags: { code: "BASE_TYPE_MAX_LENGTH", message: `Must be ${MAX_FORUM_TAGS} or fewer in length.` } });
    const tag = database_1.Tag.create({
        channel,
        name: body.name,
        moderated: body.moderated || false,
        emoji_id: body.emoji_id || undefined,
        emoji_name: body.emoji_name || undefined,
        position: Math.max(-1, ...(channel.available_tags ?? []).map((t) => t.position)) + 1,
    });
    channel.available_tags?.push(tag);
    await Promise.all([
        tag.save(),
        (0, util_1.emitEvent)({
            event: "CHANNEL_UPDATE",
            data: channel.toJSON(),
            channel_id,
        }),
    ]);
    res.json(channel.toJSON());
});
router.put("/:tag_id", (0, middlewares_1.route)({
    requestBody: "TagCreateSchema",
    permission: "MANAGE_CHANNELS",
    responses: {
        200: {
            body: "Channel",
        },
        404: {},
    },
}), async (req, res) => {
    const body = req.body;
    const { channel_id, tag_id } = req.params;
    const channel = await database_1.Channel.findOneOrFail({
        where: { id: channel_id },
        relations: { available_tags: true },
    });
    if (!channel.isForum())
        throw new Error("is not thread only channel");
    const tag = channel.available_tags?.find((tag) => tag.id == tag_id);
    //TODO better error
    if (!tag)
        throw new HTTPError_1.HTTPError("Tag not found");
    tag.assign(body);
    await Promise.all([
        tag.save(),
        (0, util_1.emitEvent)({
            event: "CHANNEL_UPDATE",
            data: channel.toJSON(),
            channel_id,
        }),
    ]);
    res.json(channel.toJSON());
});
router.delete("/:tag_id", (0, middlewares_1.route)({
    permission: "MANAGE_CHANNELS",
    responses: {
        200: {
            body: "Channel",
        },
        404: {},
    },
}), async (req, res) => {
    const { channel_id, tag_id } = req.params;
    const channel = await database_1.Channel.findOneOrFail({
        where: { id: channel_id },
        relations: { available_tags: true },
    });
    if (!channel.isForum())
        throw new Error("is not thread only channel");
    const tag = channel.available_tags?.find((t) => t.id === tag_id);
    if (!tag)
        throw new HTTPError_1.HTTPError("Tag not found", 404);
    channel.available_tags = channel.available_tags?.filter((t) => t.id !== tag.id);
    await Promise.all([
        tag.remove(),
        (0, util_1.emitEvent)({
            event: "CHANNEL_UPDATE",
            data: channel.toJSON(),
            channel_id,
        }),
    ]);
    res.json(channel.toJSON());
});
exports.default = router;
//# sourceMappingURL=tags.js.map