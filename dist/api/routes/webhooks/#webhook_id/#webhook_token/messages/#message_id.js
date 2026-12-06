"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const tslib_1 = require("tslib");
const express_1 = require("express");
const HTTPError_1 = require("lambert-server/HTTPError");
const multer_1 = tslib_1.__importDefault(require("multer"));
const util_1 = require("@spacebar/api/util");
const Webhook_1 = require("@spacebar/api/util/handlers/Webhook");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const util_2 = require("@spacebar/util");
const Interaction_1 = require("@spacebar/api/util/handlers/Interaction");
const schemas_1 = require("@spacebar/schemas");
const ComponentValidation_1 = require("@spacebar/api/util/handlers/ComponentValidation");
const util_3 = require("@spacebar/util");
const tokenEquals_1 = require("@spacebar/api/util/utility/tokenEquals");
const router = (0, express_1.Router)({ mergeParams: true });
async function interactionMessage(req) {
    const { webhook_id, webhook_token, message_id } = req.params;
    const interaction = await (0, util_2.getInteractionByToken)(webhook_id, webhook_token);
    if (!interaction)
        return undefined;
    const id = message_id === "@original" ? interaction.responseMessageId : /^\d+$/.test(message_id) ? message_id : undefined;
    const message = id ? await (0, Interaction_1.fetchInteractionMessage)(id) : null;
    if (!message)
        throw util_2.DiscordApiErrors.UNKNOWN_MESSAGE;
    const isSource = message.id === interaction.messageId;
    if (!isSource && !(0, Interaction_1.messageBelongsToInteraction)(interaction, message))
        throw util_2.DiscordApiErrors.UNKNOWN_MESSAGE;
    return { interaction, message };
}
// TODO: message content/embed string length limit
async function assertValidWebhookAuth(webhookId, webhookToken, messageId) {
    const webhook = await database_1.Webhook.findOne({ where: { id: webhookId } });
    if (!webhook)
        throw util_2.DiscordApiErrors.UNKNOWN_WEBHOOK;
    if (!(0, tokenEquals_1.tokenEquals)(webhook.token, webhookToken))
        throw util_2.DiscordApiErrors.INVALID_WEBHOOK_TOKEN_PROVIDED;
    await (0, Webhook_1.assertWebhookOwnerActive)(webhook);
    // TODO: fix error responses
    if (!/^\d+$/.test(messageId))
        throw util_2.DiscordApiErrors.UNKNOWN_MESSAGE;
    const message = await database_1.Message.findOne({ where: { id: messageId } });
    if (!message)
        throw new HTTPError_1.HTTPError(`No message found with ID ${messageId}`, 404);
    if (webhook.id != message?.webhook_id)
        throw new HTTPError_1.HTTPError(`Message does not belong to webhook ${message.webhook_id}`, 401);
    if (webhook.channel_id != message?.channel_id)
        throw new HTTPError_1.HTTPError(`Message does not belong to webhook channel ${message.channel_id}`, 401);
    return webhook;
}
const messageUpload = (0, multer_1.default)({
    limits: {
        fileSize: 1024 * 1024 * 100,
        fields: 10,
        files: 1,
    },
    storage: multer_1.default.memoryStorage(),
}); // max upload 50 mb
router.patch("/", (0, middlewares_1.route)({
    requestBody: "WebhookMessageEditSchema",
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
    authentication: "never",
}), async (req, res) => {
    const { webhook_id, webhook_token, message_id } = req.params;
    const body = req.body;
    const fromInteraction = await interactionMessage(req);
    if (fromInteraction) {
        const edited = await (0, Interaction_1.editInteractionMessage)(fromInteraction.interaction, fromInteraction.message, body);
        if (edited.id === fromInteraction.interaction.responseMessageId && fromInteraction.interaction.responseLoading) {
            fromInteraction.interaction.responseLoading = false;
            await (0, util_2.saveInteraction)(fromInteraction.interaction);
        }
        return res.json(edited.toJSON());
    }
    const webhook = await assertValidWebhookAuth(webhook_id, webhook_token, message_id);
    (0, Webhook_1.applyWebhookComponents)(webhook, body, req.query.with_components === "true");
    const message = await database_1.Message.findOneOrFail({
        where: { id: message_id, webhook_id: webhook_id },
        relations: { attachments: true },
    });
    const componentErrors = (0, ComponentValidation_1.componentMessageErrors)({ ...message, ...body }, message.flags);
    if (Object.keys(componentErrors).length)
        throw (0, util_3.FieldErrors)(componentErrors);
    const new_message = await (0, util_1.handleMessage)({
        ...message,
        // TODO: should message_reference be overridable?
        message_reference: message.message_reference,
        ...body,
        flags: body.flags == null ? message.flags : (message.flags & ~util_2.MessageFlags.WEBHOOK_SETTABLE) | util_2.MessageFlags.settable(body.flags, util_2.MessageFlags.WEBHOOK_SETTABLE),
        content: body.content === undefined ? message.content : (body.content ?? ""),
        // author_id: message.author_id,
        author_id: undefined, // skip rights check
        webhook_id: message.webhook_id,
        channel_id: message.channel_id,
        id: message_id,
        edited_timestamp: new Date(),
    }, { componentsChanged: body.components !== undefined });
    await new_message.save();
    await (0, util_2.emitEvent)({
        event: "MESSAGE_UPDATE",
        channel_id: message.channel_id,
        data: {
            ...new_message.toJSON(),
            nonce: undefined,
        },
    });
    (0, util_1.postHandleMessage)(new_message).catch((e) => console.error("[Message] post-message handler failed", e));
    return res.json(new_message.toJSON());
});
router.get("/", (0, middlewares_1.route)({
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
    authentication: "never",
}), async (req, res) => {
    const { webhook_id, webhook_token, message_id } = req.params;
    const fromInteraction = await interactionMessage(req);
    if (fromInteraction)
        return res.json(fromInteraction.message.toJSON());
    await assertValidWebhookAuth(webhook_id, webhook_token, message_id);
    const message = await database_1.Message.findOneOrFail({
        where: { id: message_id, webhook_id: webhook_id },
        relations: {
            attachments: true,
            author: true,
        },
    });
    return res.json(message.toJSON());
});
router.delete("/", (0, middlewares_1.route)({
    responses: {
        204: {},
        400: {
            body: "APIErrorResponse",
        },
        404: {},
    },
    authentication: "never",
}), async (req, res) => {
    const { webhook_id, webhook_token, message_id } = req.params;
    const fromInteraction = await interactionMessage(req);
    if (fromInteraction) {
        await (0, Interaction_1.deleteInteractionMessage)(fromInteraction.interaction, fromInteraction.message);
        return res.sendStatus(204);
    }
    await assertValidWebhookAuth(webhook_id, webhook_token, message_id);
    const message = await database_1.Message.findOneOrFail({
        where: { id: message_id, webhook_id: webhook_id },
    });
    const channel = await database_1.Channel.findOneOrFail({
        where: { id: message.channel_id },
    });
    if (channel.type === schemas_1.ChannelType.GUILD_PUBLIC_THREAD) {
        if (channel.message_count !== undefined)
            channel.message_count--;
        await channel.save();
    }
    await database_1.Message.delete({ id: message_id, webhook_id: webhook_id });
    await (0, util_2.emitEvent)({
        event: "MESSAGE_DELETE",
        channel_id: message.channel_id,
        data: {
            id: message_id,
            channel_id: message.channel_id,
            guild_id: channel.guild_id,
        },
    });
    res.sendStatus(204);
});
exports.default = router;
//# sourceMappingURL=#message_id.js.map