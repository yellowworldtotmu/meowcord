"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.executeWebhook = exports.webhookToJSON = void 0;
exports.applyWebhookUpdate = applyWebhookUpdate;
exports.applyWebhookComponents = applyWebhookComponents;
exports.assertWebhookOwnerActive = assertWebhookOwnerActive;
const polls_1 = require("../utility/polls");
const tokenEquals_1 = require("../utility/tokenEquals");
const HTTPError_1 = require("lambert-server/HTTPError");
const typeorm_1 = require("typeorm");
const Message_1 = require("./Message");
const Interaction_1 = require("./Interaction");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const schemas_1 = require("@spacebar/schemas");
const webhookToJSON = (webhook, opts = { withToken: true, withUser: true }) => ({
    id: webhook.id,
    type: webhook.type,
    guild_id: webhook.guild_id ?? null,
    channel_id: webhook.channel_id ?? null,
    name: webhook.name ?? null,
    avatar: webhook.avatar ?? null,
    application_id: webhook.application_id ?? null,
    ...(opts.withUser && webhook.user && { user: webhook.user.toPartialUser() }),
    ...(webhook.source_guild && { source_guild: webhook.source_guild.toIntegrationGuild() }),
    ...(webhook.source_channel && { source_channel: webhook.source_channel.toWebhookChannel() }),
    ...(opts.withToken &&
        webhook.token && {
        token: webhook.token,
        url: `${util_1.Config.get().api.endpointPublic}/webhooks/${webhook.id}/${webhook.token}`,
    }),
});
exports.webhookToJSON = webhookToJSON;
async function applyWebhookUpdate(webhook, body, allowChannel) {
    if (body.name === undefined && body.avatar === undefined && !(allowChannel && body.channel_id))
        throw new HTTPError_1.HTTPError("Empty webhook updates are not allowed", 50006);
    if (body.name !== undefined) {
        (0, util_1.ValidateName)(body.name);
        webhook.name = body.name;
    }
    if (body.avatar !== undefined && body.avatar !== webhook.avatar)
        webhook.avatar = body.avatar ? ((await (0, util_1.handleFile)(`/avatars/${webhook.id}`, body.avatar, `webhook:${webhook.id}`)) ?? webhook.avatar) : null;
    if (allowChannel && body.channel_id && body.channel_id !== webhook.channel_id) {
        const channel = await database_1.Channel.findOneOrFail({
            where: { id: body.channel_id, guild_id: webhook.guild_id },
        });
        webhook.channel_id = channel.id;
        webhook.channel = channel;
    }
}
function applyWebhookComponents(webhook, body, withComponents) {
    if (!body.components)
        return;
    if (webhook.application_id)
        return;
    if (!withComponents) {
        delete body.components;
        return;
    }
    const interactive = (nodes) => nodes.some((node) => !!node &&
        ((node.type === 2 && node.style !== 5 && node.style !== 6) ||
            [3, 4, 5, 6, 7, 8].includes(node.type ?? 0) ||
            interactive([...(node.components ?? []), ...(node.accessory ? [node.accessory] : []), ...(node.component ? [node.component] : [])])));
    if (interactive(body.components))
        throw (0, util_1.FieldErrors)({
            components: {
                code: "COMPONENT_INTERACTIVE_NOT_ALLOWED",
                message: "Interactive components can only be sent by application-owned webhooks.",
            },
        });
}
async function assertWebhookOwnerActive(webhook) {
    if (!webhook.user_id)
        return;
    const owner = await database_1.User.findOne({
        where: { id: webhook.user_id },
        select: { id: true, disabled: true, deleted: true, account_standing: true },
    });
    if (!owner || owner.disabled || owner.deleted || owner.account_standing === schemas_1.AccountStandingState.SUSPENDED)
        throw new HTTPError_1.HTTPError("Webhook owner account unavailable", 403);
}
const executeWebhook = async (req, res) => {
    const body = req.body;
    const messageId = util_1.Snowflake.generate();
    const { webhook_id, webhook_token } = req.params;
    const webhook = await database_1.Webhook.findOne({
        where: {
            id: webhook_id,
        },
        relations: { channel: true, guild: true, application: true },
    });
    if (!webhook) {
        const interaction = await (0, util_1.getInteractionByToken)(webhook_id, webhook_token);
        if (!interaction?.acknowledged)
            throw util_1.DiscordApiErrors.UNKNOWN_WEBHOOK;
        const files = req.files ?? [];
        const uploaded = await Promise.all(files.map((file) => (0, util_1.uploadFile)(`/attachments/${interaction.channelId}/${messageId}`, file, `application:${interaction.applicationId}`).then((f) => database_1.Attachment.create(f))));
        const data = {
            ...body,
            attachments: uploaded.length ? uploaded : body.attachments,
        };
        const original = interaction.responseLoading && interaction.responseMessageId ? await (0, Interaction_1.fetchInteractionMessage)(interaction.responseMessageId) : null;
        if (interaction.responseLoading) {
            interaction.responseLoading = false;
            await (0, util_1.saveInteraction)(interaction);
        }
        const message = original ? await (0, Interaction_1.editInteractionMessage)(interaction, original, data) : await (0, Interaction_1.createInteractionMessage)(interaction, data, { followup: true });
        return res.json(message.toJSON());
    }
    if (!(0, tokenEquals_1.tokenEquals)(webhook.token, webhook_token))
        throw util_1.DiscordApiErrors.INVALID_WEBHOOK_TOKEN_PROVIDED;
    await assertWebhookOwnerActive(webhook);
    applyWebhookComponents(webhook, body, req.query.with_components === "true");
    if (body.username) {
        (0, util_1.ValidateName)(body.username, 1, 80);
    }
    // ensure one of content, embeds, components, or file is present
    if (!body.content && !body.embeds && !body.components && !body.file && !body.attachments) {
        throw util_1.DiscordApiErrors.CANNOT_SEND_EMPTY_MESSAGE;
    }
    const wait = req.query.wait === "true";
    const thread_id = typeof req.query.thread_id === "string" ? req.query.thread_id : undefined;
    if (!wait) {
        res.status(204).send();
    }
    if (!webhook.channel.isWritable()) {
        if (wait) {
            throw new HTTPError_1.HTTPError(`Cannot send messages to channel of type ${webhook.channel.type}`, 400);
        }
        else {
            return;
        }
    }
    // TODO: creating messages by users checks if the user can bypass rate limits, we cant do that on webhooks, but maybe we could check the application if there is one?
    const limits = util_1.Config.get().limits;
    if (limits.absoluteRate.sendMessage.enabled) {
        const count = await database_1.Message.count({
            where: {
                channel_id: webhook.channel_id,
                timestamp: (0, typeorm_1.MoreThan)(new Date(Date.now() - limits.absoluteRate.sendMessage.window)),
            },
        });
        if (count >= limits.absoluteRate.sendMessage.limit)
            if (wait) {
                throw (0, util_1.FieldErrors)({
                    channel_id: {
                        code: "TOO_MANY_MESSAGES",
                        message: req.t("common:toomany.MESSAGE"),
                    },
                });
            }
            else {
                return;
            }
    }
    let sendChannel = webhook.channel;
    if (thread_id) {
        sendChannel = await database_1.Channel.findOneOrFail({
            where: {
                id: thread_id,
                parent_id: webhook.channel.id,
            },
        });
    }
    const files = req.files ?? [];
    let attachments;
    try {
        attachments = await (0, util_1.uploadMessageFiles)(`/attachments/${sendChannel.id}/${messageId}`, files, body.attachments ?? [], `webhook:${webhook.id}`);
    }
    catch (error) {
        if (wait)
            res.status(400).json({ message: error?.toString() });
        console.error("[webhookExecute] Failed to handle attachment:", error);
        return;
    }
    const embeds = body.embeds || [];
    const bodyMsg = {
        ...body,
        allowed_mentions: body.allowed_mentions
            ? {
                ...body.allowed_mentions,
                parse: body.allowed_mentions.parse,
            }
            : undefined,
    };
    const message = await (0, Message_1.handleMessage)({
        id: messageId,
        ...bodyMsg,
        flags: util_1.MessageFlags.settable(body.flags, util_1.MessageFlags.WEBHOOK_SETTABLE),
        username: body.username || webhook.name,
        avatar_url: body.avatar_url,
        type: 0,
        pinned: false,
        webhook_id: webhook.id,
        application_id: webhook.application?.id,
        embeds,
        // TODO: Support thread_id/thread_name once threads are implemented
        channel_id: sendChannel.id,
        attachments,
        timestamp: new Date(),
    });
    // eslint-disable-next-line @typescript-eslint/ban-ts-comment
    //@ts-expect-error dont care2
    message.edited_timestamp = null;
    sendChannel.last_message_id = message.id;
    await Promise.all([message.save(), sendChannel.save()]);
    (0, polls_1.scheduleSavedPoll)(message);
    await (0, util_1.emitEvent)({
        event: "MESSAGE_CREATE",
        channel_id: sendChannel.id,
        data: message.toJSON(),
    });
    // no await as it shouldnt block the message send function and silently catch error
    (0, Message_1.postHandleMessage)(message).catch((e) => console.error("[Message] post-message handler failed", e));
    if (wait)
        res.json(message.toJSON());
    return;
};
exports.executeWebhook = executeWebhook;
//# sourceMappingURL=Webhook.js.map