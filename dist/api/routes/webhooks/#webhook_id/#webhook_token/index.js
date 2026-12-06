"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const Webhook_1 = require("@spacebar/api/util/handlers/Webhook");
const boundedUpload_1 = require("@spacebar/api/util/utility/boundedUpload");
const tokenEquals_1 = require("@spacebar/api/util/utility/tokenEquals");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({
    description: "Returns a webhook object for the given id and token.",
    responses: {
        200: {
            body: "WebhookResponse",
        },
        404: {},
    },
    authentication: "never",
}), async (req, res) => {
    const { webhook_id, webhook_token } = req.params;
    const webhook = await database_1.Webhook.findOne({
        where: {
            id: webhook_id,
        },
        relations: {
            user: true,
            channel: true,
            source_channel: true,
            guild: true,
            source_guild: true,
            application: true,
        },
    });
    if (!webhook) {
        throw util_1.DiscordApiErrors.UNKNOWN_WEBHOOK;
    }
    if (!(0, tokenEquals_1.tokenEquals)(webhook.token, webhook_token)) {
        throw util_1.DiscordApiErrors.INVALID_WEBHOOK_TOKEN_PROVIDED;
    }
    return res.json((0, Webhook_1.webhookToJSON)(webhook, { withToken: true }));
});
const messageUpload = (0, boundedUpload_1.boundedMessageUpload)();
// https://discord.com/developers/docs/resources/webhook#execute-webhook
router.post("/", async (req, _res, next) => {
    const { webhook_id, webhook_token } = req.params;
    const webhook = await database_1.Webhook.findOne({
        where: { id: webhook_id },
        select: { id: true, token: true },
    });
    if (!webhook) {
        if (!(await (0, util_1.getInteractionByToken)(webhook_id, webhook_token))?.acknowledged)
            throw util_1.DiscordApiErrors.UNKNOWN_WEBHOOK;
        return next();
    }
    if (!(0, tokenEquals_1.tokenEquals)(webhook.token, webhook_token))
        throw util_1.DiscordApiErrors.INVALID_WEBHOOK_TOKEN_PROVIDED;
    next();
}, messageUpload, middlewares_1.parsePayloadJson, (0, middlewares_1.route)({
    requestBody: "WebhookExecuteSchema",
    stripNulls: true,
    query: {
        wait: {
            type: "boolean",
            required: false,
            description: "waits for server confirmation of message send before response, and returns the created message body",
        },
        thread_id: {
            type: "string",
            required: false,
            description: "Send a message to the specified thread within a webhook's channel.",
        },
        with_components: {
            type: "boolean",
            required: false,
            description: "Whether to respect the components field of the request.",
        },
    },
    responses: {
        204: {},
        400: {
            body: "APIErrorResponse",
        },
        404: {},
    },
    authentication: "never",
}), Webhook_1.executeWebhook);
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
    const { webhook_id, webhook_token } = req.params;
    const webhook = await database_1.Webhook.findOne({
        where: {
            id: webhook_id,
        },
        relations: { channel: true, guild: true, application: true },
    });
    if (!webhook)
        throw util_1.DiscordApiErrors.UNKNOWN_WEBHOOK;
    if (!(0, tokenEquals_1.tokenEquals)(webhook.token, webhook_token))
        throw util_1.DiscordApiErrors.INVALID_WEBHOOK_TOKEN_PROVIDED;
    const channel_id = webhook.channel_id;
    await database_1.Webhook.delete({ id: webhook_id });
    await (0, util_1.emitEvent)({
        event: "WEBHOOKS_UPDATE",
        channel_id,
        data: {
            channel_id,
            guild_id: webhook.guild_id, // TODO: is this even the right fix?
        },
    });
    res.sendStatus(204);
});
router.patch("/", (0, middlewares_1.route)({
    requestBody: "WebhookUpdateSchema",
    responses: {
        200: {},
        400: {
            body: "APIErrorResponse",
        },
        403: {},
        404: {},
    },
    authentication: "never",
}), async (req, res) => {
    const { webhook_id, webhook_token } = req.params;
    const body = req.body;
    const webhook = await database_1.Webhook.findOne({
        where: { id: webhook_id },
        relations: {
            user: true,
            channel: true,
            source_channel: true,
            guild: true,
            source_guild: true,
            application: true,
        },
    });
    if (!webhook)
        throw util_1.DiscordApiErrors.UNKNOWN_WEBHOOK;
    if (!(0, tokenEquals_1.tokenEquals)(webhook.token, webhook_token))
        throw util_1.DiscordApiErrors.INVALID_WEBHOOK_TOKEN_PROVIDED;
    const channel_id = webhook.channel_id;
    await (0, Webhook_1.applyWebhookUpdate)(webhook, body, false);
    await Promise.all([
        webhook.save(),
        (0, util_1.emitEvent)({
            event: "WEBHOOKS_UPDATE",
            channel_id,
            data: {
                channel_id,
                guild_id: webhook.guild_id, //TODO: is this even the right fix?
            },
        }),
    ]);
    res.json((0, Webhook_1.webhookToJSON)(webhook, { withToken: true }));
});
exports.default = router;
//# sourceMappingURL=index.js.map