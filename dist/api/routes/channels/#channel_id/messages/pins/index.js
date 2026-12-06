"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const typeorm_1 = require("typeorm");
const middlewares_1 = require("@spacebar/api/middlewares");
const schemas_1 = require("@spacebar/schemas");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const router = (0, express_1.Router)({ mergeParams: true });
router.put("/:message_id", (0, middlewares_1.route)({
    permission: "VIEW_CHANNEL",
    responses: {
        204: {},
        403: {},
        404: {},
        400: {
            body: "APIErrorResponse",
        },
    },
}), async (req, res) => {
    const { channel_id, message_id } = req.params;
    const message = await database_1.Message.findOneOrFail({
        where: { id: message_id, channel_id },
        relations: { author: true },
    });
    // * in dm channels anyone can pin messages -> only check for guilds
    if (message.guild_id)
        req.permission?.hasThrow("MANAGE_MESSAGES");
    if (message.pinned_at)
        return res.sendStatus(204);
    const pinned_count = await database_1.Message.count({
        where: { channel: { id: channel_id }, pinned_at: (0, typeorm_1.Not)((0, typeorm_1.IsNull)()) },
    });
    const { maxPins } = util_1.Config.get().limits.channel;
    if (pinned_count >= maxPins)
        throw util_1.DiscordApiErrors.MAXIMUM_PINS.withParams(maxPins);
    message.pinned_at = new Date();
    const author = await database_1.User.getPublicUser(req.user_id);
    const systemPinMessage = database_1.Message.create({
        timestamp: new Date(),
        type: 6,
        guild_id: message.guild_id,
        channel_id: message.channel_id,
        author,
        message_reference: {
            message_id: message.id,
            channel_id: message.channel_id,
            guild_id: message.guild_id,
        },
        reactions: [],
        attachments: [],
        embeds: [],
        sticker_items: [],
        edited_timestamp: undefined,
        mentions: [],
        mention_channels: [],
        mention_roles: [],
        mention_everyone: false,
    });
    await message.save();
    const publicMsg = message.toJSON();
    const publicSystem = systemPinMessage.toJSON();
    await Promise.all([
        (0, util_1.emitEvent)({
            event: "MESSAGE_UPDATE",
            channel_id,
            data: publicMsg,
        }),
        (0, util_1.emitEvent)({
            event: "CHANNEL_PINS_UPDATE",
            channel_id,
            data: {
                channel_id,
                guild_id: message.guild_id,
                last_pin_timestamp: message.pinned_at.toISOString(),
            },
        }),
        systemPinMessage.save(),
        ...(message.guild_id
            ? [
                database_1.AuditLog.log({
                    guild_id: message.guild_id,
                    user_id: req.user_id,
                    action_type: schemas_1.AuditLogEvents.MESSAGE_PIN,
                    target_id: message.author_id,
                    options: { channel_id, message_id },
                    reason: req.headers["x-audit-log-reason"],
                }),
            ]
            : []),
        (0, util_1.emitEvent)({
            event: "MESSAGE_CREATE",
            channel_id: message.channel_id,
            data: publicSystem,
        }),
    ]);
    res.sendStatus(204);
});
router.delete("/:message_id", (0, middlewares_1.route)({
    permission: "VIEW_CHANNEL",
    responses: {
        204: {},
        403: {},
        404: {},
        400: {
            body: "APIErrorResponse",
        },
    },
}), async (req, res) => {
    const { channel_id, message_id } = req.params;
    const message = await database_1.Message.findOneOrFail({
        where: { id: message_id, channel_id },
        relations: { author: true },
    });
    if (message.guild_id)
        req.permission?.hasThrow("MANAGE_MESSAGES");
    if (!message.pinned_at)
        return res.sendStatus(204);
    message.pinned_at = null;
    await message.save();
    const publicMsg2 = message.toJSON();
    await Promise.all([
        (0, util_1.emitEvent)({
            event: "MESSAGE_UPDATE",
            channel_id,
            data: publicMsg2,
        }),
        (0, util_1.emitEvent)({
            event: "CHANNEL_PINS_UPDATE",
            channel_id,
            data: {
                channel_id,
                guild_id: message.guild_id,
                last_pin_timestamp: (await database_1.Message.findOne({
                    where: { channel_id, pinned_at: (0, typeorm_1.Not)((0, typeorm_1.IsNull)()) },
                    order: { pinned_at: "DESC" },
                }))?.pinned_at?.toISOString(),
            },
        }),
        ...(message.guild_id
            ? [
                database_1.AuditLog.log({
                    guild_id: message.guild_id,
                    user_id: req.user_id,
                    action_type: schemas_1.AuditLogEvents.MESSAGE_UNPIN,
                    target_id: message.author_id,
                    options: { channel_id, message_id },
                    reason: req.headers["x-audit-log-reason"],
                }),
            ]
            : []),
    ]);
    res.sendStatus(204);
});
router.get("/", (0, middlewares_1.route)({
    permission: ["READ_MESSAGE_HISTORY"],
    query: {
        before: { type: "string" },
        limit: { type: "number" },
    },
    responses: {
        200: {
            body: "PublicMessageListResponse",
        },
        400: {
            body: "APIErrorResponse",
        },
    },
}), async (req, res) => {
    const { channel_id } = req.params;
    const limit = Math.min(Math.max(Number(req.query.limit) || 50, 1), 50);
    const before = req.query.before ? new Date(`${req.query.before}`) : undefined;
    const pins = await database_1.Message.find({
        where: {
            channel_id: channel_id,
            pinned_at: before && !isNaN(before.getTime()) ? (0, typeorm_1.LessThan)(before) : (0, typeorm_1.Not)((0, typeorm_1.IsNull)()),
        },
        take: limit + 1,
        relations: {
            author: true,
            webhook: true,
            application: true,
            mentions: true,
            mention_roles: true,
            mention_channels: true,
            sticker_items: true,
            attachments: true,
            thread: {
                recipients: {
                    user: true,
                },
            },
        },
        order: { pinned_at: "DESC" },
    });
    const has_more = pins.length > limit;
    pins.splice(limit);
    await database_1.Message.fillReplies(pins);
    const items = pins.map((message) => ({
        message: message.toPublicJSON(req.user_id),
        pinned_at: message.pinned_at,
    }));
    res.send({
        items,
        has_more,
    });
});
exports.default = router;
//# sourceMappingURL=index.js.map