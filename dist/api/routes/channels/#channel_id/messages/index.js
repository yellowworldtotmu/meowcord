"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.messageUpload = void 0;
exports.fillInteractionUsers = fillInteractionUsers;
const tslib_1 = require("tslib");
const util_1 = require("@spacebar/api/util");
const middlewares_1 = require("@spacebar/api/middlewares");
const federationAuthorship_1 = require("@spacebar/api/util/utility/federationAuthorship");
const database_1 = require("@spacebar/database");
const util_2 = require("@spacebar/util");
const express_1 = require("express");
const HTTPError_1 = require("lambert-server/HTTPError");
const multer_1 = tslib_1.__importDefault(require("multer"));
const boundedUpload_1 = require("@spacebar/api/util/utility/boundedUpload");
const typeorm_1 = require("typeorm");
const schemas_1 = require("@spacebar/schemas");
const router = (0, express_1.Router)({ mergeParams: true });
// https://discord.com/developers/docs/resources/channel#create-message
// get messages
router.get("/", (0, middlewares_1.route)({
    query: {
        around: {
            type: "string",
        },
        before: {
            type: "string",
        },
        after: {
            type: "string",
        },
        limit: {
            type: "number",
            description: "max number of messages to return (1-100). defaults to 50",
        },
    },
    responses: {
        200: {
            body: "PublicMessageListResponse",
        },
        400: {
            body: "APIErrorResponse",
        },
        403: {},
        404: {},
    },
}), async (req, res) => {
    const { channel_id } = req.params;
    const channel = await database_1.Channel.findOneOrFail({
        where: { id: channel_id },
    });
    if (!channel)
        throw new HTTPError_1.HTTPError("Channel not found", 404);
    if (!channel.guild_id)
        channel.recipients = await database_1.Recipient.find({ where: { channel_id } });
    if (channel.threadOnly())
        return res.json([]);
    (0, schemas_1.isTextChannel)(channel.type);
    const around = req.query.around ? `${req.query.around}` : undefined;
    const before = req.query.before ? `${req.query.before}` : undefined;
    const after = req.query.after ? `${req.query.after}` : undefined;
    const limit = Number(req.query.limit ?? 50);
    if (!Number.isInteger(limit) || limit < 1 || limit > 100)
        throw new HTTPError_1.HTTPError("limit must be between 1 and 100", 422);
    const permissions = await (0, util_2.getPermission)(req.user_id, channel.guild_id, channel, {
        user: req.user?.id === req.user_id ? req.user : undefined,
    });
    permissions.hasThrow("VIEW_CHANNEL");
    if (channel.guild_id)
        database_1.GuildInsights.visit(channel_id, req.user_id);
    if (!permissions.has("READ_MESSAGE_HISTORY"))
        return res.json([]);
    const query = {
        order: { id: "DESC" },
        take: limit,
        where: { channel_id },
    };
    let messages;
    if (around) {
        query.take = Math.floor(limit / 2);
        if (query.take != 0) {
            const [right, left] = await Promise.all([
                database_1.Message.find({
                    ...query,
                    where: { channel_id, id: (0, typeorm_1.LessThan)(around) },
                }),
                database_1.Message.find({
                    ...query,
                    where: { channel_id, id: (0, typeorm_1.MoreThanOrEqual)(around) },
                    order: { id: "ASC" },
                }),
            ]);
            left.push(...right);
            messages = left.sort((a, b) => (BigInt(b.id) > BigInt(a.id) ? 1 : -1));
        }
        else {
            query.take = 1;
            const message = await database_1.Message.findOne({
                ...query,
                where: { channel_id, id: around },
            });
            messages = message ? [message] : [];
        }
    }
    else {
        if (after) {
            if (BigInt(after) > BigInt(util_2.Snowflake.generate()))
                throw new HTTPError_1.HTTPError("after parameter must not be greater than current time", 422);
            query.where.id = (0, typeorm_1.MoreThan)(after);
            query.order = { id: "ASC" };
        }
        else if (before) {
            if (BigInt(before) > BigInt(util_2.Snowflake.generate()))
                throw new HTTPError_1.HTTPError("before parameter must not be greater than current time", 422);
            query.where.id = (0, typeorm_1.LessThan)(before);
        }
        messages = await database_1.Message.find(query);
        if (after)
            messages.reverse();
    }
    await database_1.Message.loadRelations(messages);
    const attach = async (key, ids, load) => {
        const wanted = [...new Set(messages.map(ids).filter((id) => !!id))];
        const found = new Map((wanted.length ? await load(wanted) : []).map((entity) => [entity.id, entity]));
        for (const message of messages)
            message[key] = (found.get(ids(message) ?? "") ?? null);
    };
    await Promise.all([
        attach("webhook", (m) => m.webhook_id, (ids) => database_1.Webhook.find({ where: { id: (0, typeorm_1.In)(ids) } })),
        attach("application", (m) => m.application_id, (ids) => database_1.Application.find({ where: { id: (0, typeorm_1.In)(ids) } })),
        attach("thread", (m) => m.thread_id, (ids) => database_1.Channel.find({
            where: { id: (0, typeorm_1.In)(ids) },
            relations: { recipients: { user: true } },
            relationLoadStrategy: "query",
        })),
    ]);
    await database_1.Message.fillReplies(messages);
    const ret = messages.map((msg) => {
        const x = msg.toPublicJSON(req.user_id);
        if (!x.author)
            x.author = {
                id: "4",
                discriminator: "0000",
                username: "Deleted User",
                public_flags: 0,
                avatar: null,
            };
        x.attachments =
            msg.attachments?.map((y) => {
                const att = y.toJSON();
                att.proxy_url = (0, util_2.getUrlSignature)(new util_2.NewUrlSignatureData({
                    url: att.proxy_url,
                    userAgent: req.headers["user-agent"],
                    ip: req.ip,
                }))
                    .applyToUrl(att.proxy_url)
                    .toString();
                att.url = (0, util_2.getUrlSignature)(new util_2.NewUrlSignatureData({
                    url: att.url,
                    userAgent: req.headers["user-agent"],
                    ip: req.ip,
                }))
                    .applyToUrl(att.url)
                    .toString();
                return att;
            }) ?? [];
        /**
        Some clients ( discord.js ) only check if a property exists within the response,
        which causes errors when, say, the `application` property is `null`.
        **/
        // for (var curr in x) {
        // 	if (x[curr] === null)
        // 		delete x[curr];
        // }
        return x;
    });
    //console.log(ret);
    await fillInteractionUsers(ret);
    return res.json(ret);
});
/** Resolve each interaction author once per page and expose public fields only. */
async function fillInteractionUsers(messages) {
    const pending = messages.filter((message) => message.interaction_metadata?.user_id && !message.interaction_metadata.user);
    const ids = [...new Set(pending.map((message) => message.interaction_metadata.user_id))];
    if (!ids.length)
        return;
    const users = await database_1.User.find({
        where: { id: (0, typeorm_1.In)(ids) },
        select: Object.fromEntries(schemas_1.PublicUserProjection.map((key) => [key, true])),
    });
    const publicUsers = new Map(users.map((user) => [user.id, user.toPublicUser()]));
    for (const message of pending) {
        const user = publicUsers.get(message.interaction_metadata.user_id);
        if (!user)
            continue; // Deleted users must not fail an entire history page.
        message.interaction_metadata.user = user;
        if (message.interaction)
            message.interaction.user = user;
    }
}
exports.messageUpload = (0, multer_1.default)({
    limits: {
        fileSize: Math.min(util_2.Config.get().limits.message.maxAttachmentSize, boundedUpload_1.MAX_UPLOAD_REQUEST_BYTES),
        fields: 10,
        files: util_2.Config.get().limits.message.maxAttachments,
    },
    storage: (0, boundedUpload_1.boundedMemoryStorage)(),
});
/**
 TODO: dynamically change limit of MessageCreateSchema with config

 https://discord.com/developers/docs/resources/channel#create-message
 TODO: text channel slowdown (per-user and across-users)
 Q: trim and replace message content and every embed field A: NO, given this cannot be implemented in E2EE channels
 TODO: only dispatch notifications for mentions denoted in allowed_mentions
**/
// Send message
router.post("/", exports.messageUpload.any(), middlewares_1.parsePayloadJson, (0, middlewares_1.route)({
    requestBody: "MessageCreateSchema",
    stripNulls: {
        components: true,
        embeds: true,
    },
    permission: "VIEW_CHANNEL",
    channelRelations: { recipients: { user: true } },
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
    const { channel_id } = req.params;
    const { mobile_network_type, signal_strength, ...body } = req.body;
    if (body.components?.length && !req.user_bot)
        throw (0, util_2.FieldErrors)({
            components: {
                code: "COMPONENT_VALIDATION_FAILED",
                message: "Only applications can send message components",
            },
        });
    const messageId = util_2.Snowflake.generate();
    const channel = req.channel;
    if (channel.isThread()) {
        req.permission.hasThrow("SEND_MESSAGES_IN_THREADS");
        if (channel.thread_metadata?.locked && !req.permission.hasWithMfa("MANAGE_THREADS"))
            throw util_2.DiscordApiErrors.THREAD_IS_LOCKED;
    }
    else {
        req.permission.hasThrow("SEND_MESSAGES");
    }
    if (!channel.isWritable()) {
        throw new HTTPError_1.HTTPError(`Cannot send messages to channel of type ${channel.type}`, 400);
    }
    if (body.poll && !(0, schemas_1.isTextChannel)(channel.type)) {
        throw util_2.DiscordApiErrors.POLL_INVALID_CHANNEL_TYPE;
    }
    const dmViaGuilds = await (0, util_1.assertCanSendDirectMessage)(channel, req.user_id);
    if (channel.guild_id)
        await (0, util_1.assertGuildVerification)(channel.guild_id, req.user_id, req.permission.cache);
    if (body.nonce) {
        const existing = await database_1.Message.findOne({
            where: {
                nonce: body.nonce,
                channel_id: channel.id,
                author_id: req.user_id,
                timestamp: (0, typeorm_1.MoreThan)(new Date(Date.now() - 5 * 60 * 1000)),
            },
            relations: {
                author: true,
                attachments: true,
                mentions: true,
                mention_roles: true,
                sticker_items: true,
            },
        });
        if (existing) {
            return res.json({ ...existing.toPublicJSON(req.user_id), nonce: existing.nonce });
        }
    }
    if (!req.rights.has(util_2.Rights.FLAGS.BYPASS_RATE_LIMITS)) {
        const limits = util_2.Config.get().limits;
        if (limits.absoluteRate.sendMessage.enabled) {
            const count = await database_1.Message.count({
                where: {
                    channel_id,
                    author_id: req.user_id,
                    id: (0, typeorm_1.MoreThan)((BigInt(Date.now() - limits.absoluteRate.sendMessage.window - util_2.Snowflake.EPOCH) << 22n).toString()),
                },
            });
            if (count >= limits.absoluteRate.sendMessage.limit)
                throw (0, util_2.FieldErrors)({
                    channel_id: {
                        code: "TOO_MANY_MESSAGES",
                        message: req.t("common:toomany.MESSAGE"),
                    },
                });
        }
    }
    (0, util_1.assertNoHarmfulLinks)(body.content);
    const files = req.files ?? [];
    await (0, util_1.enforceQuarantine)({ user_id: req.user_id, federated: !!req.user?.federated_instance, bot: req.user_bot, system: req.user?.system, rights: req.rights }, {
        content: body.content,
        attachments: files.length + (body.attachments?.length ?? 0),
        embeds: (body.embeds?.length ?? 0) + (body.embed ? 1 : 0),
        guild_id: channel.guild_id,
        channel_id: channel.id,
    });
    const attachmentFacts = files.length || body.attachments?.length ? await (0, util_1.messageAttachmentFacts)(files, body.attachments ?? [], req.user_id, channel.id) : [];
    await (0, util_1.checkSpam)({
        user_id: req.user_id,
        channel,
        content: body.content,
        message_id: messageId,
        permission: req.permission,
        rights: req.rights,
        bot: req.user_bot,
        system: req.user?.system,
        account: req.user,
        knownRecipient: channel.type === schemas_1.ChannelType.DM && !dmViaGuilds.length,
        encrypted: !!body.encrypted,
        attachments: (0, util_1.spamAttachmentHashes)(attachmentFacts),
    });
    if (channel.guild_id)
        await (0, util_1.checkAutomod)({
            guild_id: channel.guild_id,
            channel,
            user_id: req.user_id,
            content: body.content,
            permission: req.permission,
            message_id: messageId,
        });
    let attachments;
    try {
        attachments = await (0, util_2.uploadMessageFiles)(`/attachments/${channel.id}/${messageId}`, files, body.attachments ?? []);
    }
    catch (error) {
        return res.status(400).json({ message: error?.toString() });
    }
    const message = await (0, util_1.publishUserMessage)({
        channel,
        user_id: req.user_id,
        body,
        message_id: messageId,
        attachments,
        permission: req.permission,
        attachmentHashes: attachmentFacts.map((fact) => fact.hash),
        authorship: (0, federationAuthorship_1.relayedAuthorship)(req),
    });
    if (dmViaGuilds.length) {
        const recipient = channel.recipients?.find((r) => r.user_id !== req.user_id)?.user_id;
        if (recipient)
            (0, util_1.recordGuildMemberDm)(dmViaGuilds, req.user_id, recipient).catch((e) => console.error("[Safety] dm raid check failed", e));
    }
    return res.json({
        ...message.withSignedAttachments(new util_2.NewUrlUserSignatureData({
            ip: req.ip,
            userAgent: req.headers["user-agent"],
        })),
        nonce: message.nonce ?? undefined,
    });
});
router.delete("/ack", (0, middlewares_1.route)({
    requestBody: "AcknowledgeDeleteSchema",
    responses: {
        204: {},
    },
}), async (req, res) => {
    const { channel_id } = req.params; // not really a channel id if read_state_type != CHANNEL
    const body = req.body;
    if (body.version != 2)
        return res.status(204).send();
    // TODO: handle other read state types
    if (body.read_state_type != schemas_1.ReadStateType.CHANNEL)
        return res.status(204).send();
    const readState = await database_1.ReadState.findOne({ where: { channel_id, user_id: req.user_id } });
    if (readState) {
        await readState.remove();
    }
    res.status(204).send();
});
exports.default = router;
//# sourceMappingURL=index.js.map