"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const tslib_1 = require("tslib");
const util_1 = require("@spacebar/api/util");
const express_1 = require("express");
const HTTPError_1 = require("lambert-server/HTTPError");
const multer_1 = tslib_1.__importDefault(require("multer"));
const util_2 = require("@spacebar/api/util");
const middlewares_1 = require("@spacebar/api/middlewares");
const federationAuthorship_1 = require("@spacebar/api/util/utility/federationAuthorship");
const database_1 = require("@spacebar/database");
const util_3 = require("@spacebar/util");
const schemas_1 = require("@spacebar/schemas");
const ComponentValidation_1 = require("@spacebar/api/util/handlers/ComponentValidation");
const router = (0, express_1.Router)({ mergeParams: true });
// TODO: message content/embed string length limit
const messageUpload = (0, multer_1.default)({
    limits: {
        fileSize: 1024 * 1024 * 100,
        fields: 10,
        files: 1,
    },
    storage: multer_1.default.memoryStorage(),
}); // max upload 50 mb
router.patch("/", (0, middlewares_1.route)({
    requestBody: "MessageEditSchema",
    permission: "SEND_MESSAGES",
    right: "SEND_MESSAGES",
    responses: {
        200: {
            body: "PublicMessage",
        },
        400: {
            body: "APIErrorResponse",
        },
        403: {},
        404: {},
    },
}), async (req, res) => {
    const { message_id, channel_id } = req.params;
    let body = req.body;
    if (body.components?.length && !req.user_bot)
        throw (0, util_3.FieldErrors)({
            components: {
                code: "COMPONENT_VALIDATION_FAILED",
                message: "Only applications can send message components",
            },
        });
    const message = await database_1.Message.findOneOrFail({
        where: { id: message_id, channel_id },
        relations: {
            attachments: true,
            author: true,
            mentions: true,
            mention_roles: true,
            sticker_items: true,
        },
    });
    const permissions = await (0, util_3.getPermission)(req.user_id, undefined, channel_id);
    const rights = await (0, util_3.getRights)(req.user_id);
    if (req.user_id !== message.author_id) {
        if (!rights.has("MANAGE_MESSAGES")) {
            permissions.hasThrow("MANAGE_MESSAGES");
            body = { flags: body.flags };
            // guild admins can only suppress embeds of other messages, no such restriction imposed to instance-wide admins
        }
        else if (!permissions.has("MANAGE_MESSAGES"))
            await (0, util_1.noteRightsBypass)(req, "MANAGE_MESSAGES", message.author_id);
    }
    else
        rights.hasThrow("SELF_EDIT_MESSAGES");
    const componentErrors = (0, ComponentValidation_1.componentMessageErrors)({ ...message, ...body }, message.flags);
    if (Object.keys(componentErrors).length)
        throw (0, util_3.FieldErrors)(componentErrors);
    const suppress = Number(util_3.MessageFlags.FLAGS.SUPPRESS_EMBEDS);
    const editable = suppress | (req.user_bot && req.user_id === message.author_id ? ComponentValidation_1.COMPONENTS_V2 : 0);
    const flags = body.flags === undefined || body.flags === null ? message.flags : (message.flags & ~editable) | (body.flags & editable) | (message.flags & ComponentValidation_1.COMPONENTS_V2);
    if (Object.keys(body).every((key) => key === "flags")) {
        const unsuppressed = (message.flags & suppress) !== 0 && (flags & suppress) === 0;
        message.flags = flags;
        if (flags & suppress)
            message.embeds = message.embeds.filter((embed) => embed.type === schemas_1.EmbedType.rich);
        await database_1.Message.update({ id: message.id, channel_id }, { flags: message.flags, embeds: message.embeds });
        await (0, util_3.emitEvent)({
            event: "MESSAGE_UPDATE",
            channel_id,
            data: { ...message.toJSON(), nonce: undefined },
        });
        if (unsuppressed)
            (0, util_2.postHandleMessage)(message).catch((e) => console.error("[Message] post-message handler failed", e));
        return res.json(message.toPublicJSON(req.user_id));
    }
    if (message.poll) {
        throw util_3.DiscordApiErrors.POLL_CANNOT_EDIT_MESSAGE;
    }
    if (body.content !== undefined && body.content !== message.content) {
        (0, util_2.assertNoHarmfulLinks)(body.content ?? "");
        if (message.author_id === req.user_id)
            await (0, util_2.enforceQuarantine)({ user_id: req.user_id, federated: !!req.user?.federated_instance, bot: req.user_bot, system: req.user?.system, rights: req.rights }, { content: body.content ?? "", guild_id: message.guild_id, channel_id });
        if (message.author_id === req.user_id)
            await (0, util_2.checkSpam)({
                user_id: req.user_id,
                channel: { id: channel_id, guild_id: message.guild_id },
                content: body.content ?? "",
                message_id: message.id,
                permission: permissions,
                rights: req.rights,
                bot: req.user_bot,
                system: req.user?.system,
                account: req.user,
                edit: true,
                encrypted: !!body.encrypted,
            });
    }
    if (message.guild_id && body.content !== undefined && body.content !== message.content) {
        const channel = await database_1.Channel.findOneOrFail({ where: { id: channel_id } });
        await (0, util_2.checkAutomod)({
            guild_id: message.guild_id,
            channel,
            user_id: req.user_id,
            content: body.content ?? "",
            permission: permissions,
            message_id: message.id,
        });
    }
    const attachments = body.attachments?.map((attachment) => "uploaded_filename" in attachment ? attachment : (message.attachments?.find((existing) => existing.id === attachment.id) ?? attachment));
    const new_message = await (0, util_2.handleMessage)({
        ...message,
        ...body,
        message_reference: message.message_reference,
        content: body.content === undefined ? message.content : (body.content ?? ""),
        flags,
        attachments: attachments ?? message.attachments,
        sticker_ids: message.sticker_items?.map((sticker) => sticker.id),
        author_id: message.author_id,
        channel_id,
        id: message_id,
        edited_timestamp: body.content !== undefined && body.content !== message.content ? new Date() : (message.edited_timestamp ?? new Date()),
    }, { componentsChanged: body.components !== undefined });
    if (new_message.flags & suppress)
        new_message.embeds = new_message.embeds.filter((embed) => embed.type === schemas_1.EmbedType.rich);
    const authorship = (0, federationAuthorship_1.relayedAuthorship)(req);
    if (authorship && req.user_id === message.author_id)
        new_message.authorship = authorship;
    await new_message.save();
    await (0, util_3.emitEvent)({
        event: "MESSAGE_UPDATE",
        channel_id,
        data: {
            ...new_message.toJSON(),
            nonce: undefined,
        },
    });
    (0, util_2.postHandleMessage)(new_message).catch((e) => console.error("[Message] post-message handler failed", e));
    await (0, util_2.syncCrosspostCopies)(new_message);
    return res.json(new_message.toPublicJSON(req.user_id));
});
// Backfill message with specific timestamp
router.put("/", messageUpload.single("file"), middlewares_1.parsePayloadJson, (0, middlewares_1.route)({
    requestBody: "MessageCreateSchema",
    permission: "SEND_MESSAGES",
    right: "SEND_BACKDATED_EVENTS",
    responses: {
        200: {
            body: "PublicMessage",
        },
        400: {
            body: "APIErrorResponse",
        },
        403: {},
        404: {},
    },
}), async (req, res) => {
    const { channel_id, message_id } = req.params;
    const body = req.body;
    const attachments = body.attachments ?? [];
    const rights = await (0, util_3.getRights)(req.user_id);
    rights.hasThrow("SEND_MESSAGES");
    // regex to check if message contains anything other than numerals ( also no decimals )
    if (!message_id.match(/^\+?\d+$/)) {
        throw new HTTPError_1.HTTPError("Message IDs must be positive integers", 400);
    }
    const snowflake = util_3.Snowflake.deconstruct(message_id);
    if (Date.now() < snowflake.timestamp) {
        // message is in the future
        throw util_3.SpacebarApiErrors.CANNOT_BACKFILL_TO_THE_FUTURE;
    }
    const exists = await database_1.Message.findOne({
        where: { id: message_id, channel_id: channel_id },
    });
    if (exists) {
        throw util_3.SpacebarApiErrors.CANNOT_REPLACE_BY_BACKFILL;
    }
    if (req.file) {
        try {
            const file = await (0, util_3.uploadFile)(`/attachments/${req.params.channel_id}/${message_id}`, req.file);
            attachments.push(database_1.Attachment.create(file));
        }
        catch (error) {
            return res.status(400).json(error);
        }
    }
    const channel = await database_1.Channel.findOneOrFail({
        where: { id: channel_id },
        relations: { recipients: { user: true } },
    });
    const embeds = body.embeds || [];
    if (body.embed)
        embeds.push(body.embed);
    const message = await (0, util_2.handleMessage)({
        ...body,
        type: 0,
        pinned: false,
        author_id: req.user_id,
        id: message_id,
        embeds,
        channel_id: channel_id,
        attachments,
        edited_timestamp: undefined,
        timestamp: new Date(snowflake.timestamp),
    });
    //Fix for the client bug
    delete message.member;
    await message.save();
    (0, util_1.scheduleSavedPoll)(message);
    const publicMsg = message.toJSON();
    await Promise.all([
        (0, util_3.emitEvent)({
            event: "MESSAGE_CREATE",
            channel_id: channel_id,
            data: publicMsg,
        }),
        channel.save(),
    ]);
    // no await as it shouldnt block the message send function and silently catch error
    (0, util_2.postHandleMessage)(message).catch((e) => console.error("[Message] post-message handler failed", e));
    return res.json(message.withSignedAttachments(new util_3.NewUrlUserSignatureData({
        ip: req.ip,
        userAgent: req.headers["user-agent"],
    })));
});
router.get("/", (0, middlewares_1.route)({
    permission: "VIEW_CHANNEL",
    responses: {
        200: {
            body: "PublicMessage",
        },
        400: {
            body: "APIErrorResponse",
        },
        403: {},
        404: {},
    },
}), async (req, res) => {
    const { message_id, channel_id } = req.params;
    const message = await database_1.Message.findOneOrFail({
        where: { id: message_id, channel_id },
        relations: {
            author: true,
            webhook: true,
            application: true,
            mentions: true,
            mention_roles: true,
            mention_channels: true,
            sticker_items: true,
            attachments: true,
            thread: { recipients: { user: true } },
        },
    });
    const permissions = await (0, util_3.getPermission)(req.user_id, undefined, channel_id);
    if (message.author_id !== req.user_id)
        permissions.hasThrow("READ_MESSAGE_HISTORY");
    return res.json(message.toPublicJSON(req.user_id));
});
router.delete("/", (0, middlewares_1.route)({
    responses: {
        204: {},
        400: {
            body: "APIErrorResponse",
        },
        404: {},
    },
}), async (req, res) => {
    const { message_id, channel_id } = req.params;
    const channel = await database_1.Channel.findOneOrFail({
        where: { id: channel_id },
    });
    const message = await database_1.Message.findOneOrFail({
        where: { id: message_id, channel_id: channel_id },
    });
    const rights = await (0, util_3.getRights)(req.user_id);
    if (message.author_id !== req.user_id) {
        if (!rights.has("MANAGE_MESSAGES")) {
            const permission = await (0, util_3.getPermission)(req.user_id, channel.guild_id, channel_id);
            permission.hasThrow("MANAGE_MESSAGES");
        }
        else if (!(await (0, util_1.permitted)(async () => (await (0, util_3.getPermission)(req.user_id, channel.guild_id, channel_id)).has("MANAGE_MESSAGES"))))
            await (0, util_1.noteRightsBypass)(req, "MANAGE_MESSAGES", message.author_id);
    }
    else
        rights.hasThrow("SELF_DELETE_MESSAGES");
    await database_1.Message.delete({ id: message_id, channel_id: channel_id });
    if (channel.guild_id && message.author_id && message.author_id !== req.user_id)
        await database_1.AuditLog.logMessageDelete(channel.guild_id, req.user_id, message.author_id, channel_id, req.headers["x-audit-log-reason"]);
    if (channel.isThread() && message.id !== channel.id && message.type !== schemas_1.MessageType.THREAD_STARTER_MESSAGE && (channel.message_count ?? 0) > 0)
        await database_1.Channel.getRepository().decrement({ id: channel.id }, "message_count", 1);
    await (0, util_3.emitEvent)({
        event: "MESSAGE_DELETE",
        channel_id,
        data: {
            id: message_id,
            channel_id,
            guild_id: channel.guild_id,
        },
    });
    await (0, util_2.syncCrosspostCopies)(message, true);
    res.sendStatus(204);
});
exports.default = router;
//# sourceMappingURL=index.js.map