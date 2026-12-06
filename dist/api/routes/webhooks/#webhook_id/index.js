"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const schemas_1 = require("@spacebar/schemas");
const Webhook_1 = require("@spacebar/api/util/handlers/Webhook");
const router = (0, express_1.Router)({ mergeParams: true });
const assertCanManageWebhook = async (user_id, webhook) => {
    if (!webhook.guild_id) {
        if (webhook.user_id !== user_id)
            throw util_1.DiscordApiErrors.UNKNOWN_WEBHOOK;
        return;
    }
    const permission = await (0, util_1.getPermission)(user_id, webhook.guild_id, webhook.channel_id ?? undefined);
    if (!permission.has("MANAGE_WEBHOOKS"))
        throw util_1.DiscordApiErrors.UNKNOWN_WEBHOOK;
    permission.assertMfa("MANAGE_WEBHOOKS");
};
router.get("/", (0, middlewares_1.route)({
    description: "Returns a webhook object for the given id. Requires the MANAGE_WEBHOOKS permission or to be the owner of the webhook.",
    responses: {
        200: {
            body: "WebhookResponse",
        },
        404: {},
    },
}), async (req, res) => {
    const { webhook_id } = req.params;
    const webhook = await database_1.Webhook.findOneOrFail({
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
    await assertCanManageWebhook(req.user_id, webhook);
    return res.json((0, Webhook_1.webhookToJSON)(webhook));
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
    const { webhook_id } = req.params;
    const webhook = await database_1.Webhook.findOneOrFail({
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
    await assertCanManageWebhook(req.user_id, webhook);
    const channel_id = webhook.channel_id;
    await database_1.Webhook.delete({ id: webhook_id });
    if (webhook.guild_id)
        await database_1.AuditLog.log({
            guild_id: webhook.guild_id,
            user_id: req.user_id,
            action_type: schemas_1.AuditLogEvents.WEBHOOK_DELETE,
            target_id: webhook.id,
            changes: database_1.AuditLog.diff({ type: webhook.type, name: webhook.name, channel_id, avatar_hash: webhook.avatar }, {}, ["type", "name", "channel_id", "avatar_hash"]),
            reason: req.headers["x-audit-log-reason"],
        });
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
        200: {
            body: "WebhookCreateResponse",
        },
        400: {
            body: "APIErrorResponse",
        },
        403: {},
        404: {},
    },
}), async (req, res) => {
    const { webhook_id } = req.params;
    const body = req.body;
    const webhook = await database_1.Webhook.findOneOrFail({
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
    await assertCanManageWebhook(req.user_id, webhook);
    if (webhook.guild_id && body.channel_id && body.channel_id !== webhook.channel_id)
        await assertCanManageWebhook(req.user_id, { ...webhook, channel_id: body.channel_id });
    const previousChannelId = webhook.channel_id;
    const before = {
        name: webhook.name,
        channel_id: webhook.channel_id,
        avatar_hash: webhook.avatar,
    };
    await (0, Webhook_1.applyWebhookUpdate)(webhook, body, true);
    const changes = database_1.AuditLog.diff(before, { name: webhook.name, channel_id: webhook.channel_id, avatar_hash: webhook.avatar }, ["name", "channel_id", "avatar_hash"]);
    if (webhook.guild_id && changes.length)
        await database_1.AuditLog.log({
            guild_id: webhook.guild_id,
            user_id: req.user_id,
            action_type: schemas_1.AuditLogEvents.WEBHOOK_UPDATE,
            target_id: webhook.id,
            changes,
            reason: req.headers["x-audit-log-reason"],
        });
    const channel_id = webhook.channel_id;
    if (previousChannelId !== channel_id)
        await (0, util_1.emitEvent)({
            event: "WEBHOOKS_UPDATE",
            channel_id: previousChannelId,
            data: { channel_id: previousChannelId, guild_id: webhook.guild_id },
        });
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
    res.json((0, Webhook_1.webhookToJSON)(webhook));
});
exports.default = router;
//# sourceMappingURL=index.js.map