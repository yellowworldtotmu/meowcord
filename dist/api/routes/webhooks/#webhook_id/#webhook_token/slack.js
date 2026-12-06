"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const HTTPError_1 = require("lambert-server/HTTPError");
const middlewares_1 = require("@spacebar/api/middlewares");
const schemas_1 = require("@spacebar/schemas");
const Webhook_1 = require("../../../../util/handlers/Webhook");
const router = (0, express_1.Router)({ mergeParams: true });
const slackColors = { good: 0x2eb886, warning: 0xdaa038, danger: 0xa30200 };
const slackText = (text) => text
    ?.replace(/<!(?:channel|everyone)>/g, "@everyone")
    .replace(/<!here>/g, "@here")
    .replace(/<((?:https?|mailto):[^|>]+)\|([^>]+)>/g, "[$2]($1)")
    .replace(/<((?:https?|mailto):[^>]+)>/g, "$1")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&");
const slackEmbed = (attachment) => {
    const color = attachment.color ? (slackColors[attachment.color] ?? parseInt(attachment.color.replace(/^#/, ""), 16)) : undefined;
    const ts = Number(attachment.ts);
    const description = [attachment.pretext, attachment.text].map(slackText).filter(Boolean).join("\n");
    return {
        type: schemas_1.EmbedType.rich,
        ...(attachment.title && { title: slackText(attachment.title) }),
        ...(attachment.title_link && { url: attachment.title_link }),
        ...(description && { description }),
        ...(color !== undefined && !Number.isNaN(color) && { color }),
        ...(attachment.author_name && {
            author: {
                name: attachment.author_name,
                url: attachment.author_link,
                icon_url: attachment.author_icon,
            },
        }),
        ...(attachment.fields?.length && {
            fields: attachment.fields.map((field) => ({
                name: slackText(field.title) || "​",
                value: slackText(field.value) || "​",
                inline: !!field.short,
            })),
        }),
        ...(attachment.image_url && { image: { url: attachment.image_url } }),
        ...(attachment.thumb_url && { thumbnail: { url: attachment.thumb_url } }),
        ...(attachment.footer && {
            footer: { text: attachment.footer, icon_url: attachment.footer_icon },
        }),
        ...(attachment.ts !== undefined && !Number.isNaN(ts) && { timestamp: new Date(ts * 1000) }),
    };
};
const parseSlackWebhook = (req, _res, next) => {
    const body = (typeof req.body?.payload === "string" ? JSON.parse(req.body.payload) : req.body);
    if (!body || typeof body !== "object")
        throw new HTTPError_1.HTTPError("Invalid Slack payload", 400);
    const payload = {
        ...(body.text && { content: slackText(body.text) }),
        ...(body.username && { username: body.username }),
        ...(body.icon_url && { avatar_url: body.icon_url }),
        ...(Array.isArray(body.attachments) && body.attachments.length && { embeds: body.attachments.slice(0, 10).map(slackEmbed) }),
    };
    req.body = payload;
    next();
};
router.post("/", parseSlackWebhook, (0, middlewares_1.route)({
    requestBody: "WebhookExecuteSchema",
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
exports.default = router;
//# sourceMappingURL=slack.js.map