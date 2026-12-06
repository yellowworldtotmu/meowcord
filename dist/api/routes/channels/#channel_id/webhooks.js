"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const tslib_1 = require("tslib");
const node_crypto_1 = tslib_1.__importDefault(require("node:crypto"));
const express_1 = require("express");
const HTTPError_1 = require("lambert-server/HTTPError");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const Webhook_1 = require("@spacebar/api/util/handlers/Webhook");
const schemas_1 = require("@spacebar/schemas");
const extensions_1 = require("@spacebar/extensions");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({
    description: "Returns a list of channel webhook objects. Requires the MANAGE_WEBHOOKS permission.",
    permission: "MANAGE_WEBHOOKS",
    responses: {
        200: {
            body: "WebhookListResponse",
        },
    },
}), async (req, res) => {
    const { channel_id } = req.params;
    const webhooks = await database_1.Webhook.find({
        where: { channel_id },
        relations: {
            user: true,
            channel: true,
            source_channel: true,
            guild: true,
            source_guild: true,
            application: true,
        },
    });
    return res.json(webhooks.map((webhook) => (0, Webhook_1.webhookToJSON)(webhook)));
});
// TODO: use Image Data Type for avatar instead of String
router.post("/", (0, middlewares_1.route)({
    requestBody: "WebhookCreateSchema",
    permission: "MANAGE_WEBHOOKS",
    responses: {
        200: {
            body: "WebhookCreateResponse",
        },
        400: {
            body: "APIErrorResponse",
        },
        403: {},
    },
}), async (req, res) => {
    const { channel_id } = req.params;
    const channel = await database_1.Channel.findOneOrFail({
        where: { id: channel_id },
    });
    (0, schemas_1.isTextChannel)(channel.type);
    if (!channel.guild_id)
        throw new HTTPError_1.HTTPError("Not a guild channel", 400);
    const webhook_count = await database_1.Webhook.count({ where: { channel_id } });
    const { maxWebhooks } = util_1.Config.get().limits.channel;
    if (maxWebhooks && webhook_count > maxWebhooks)
        throw util_1.DiscordApiErrors.MAXIMUM_WEBHOOKS.withParams(maxWebhooks);
    let { avatar, name } = req.body;
    name = (0, extensions_1.trimSpecial)(name);
    // TODO: move this
    if (name) {
        (0, util_1.ValidateName)(name);
    }
    const id = util_1.Snowflake.generate();
    if (avatar)
        avatar = await (0, util_1.handleFile)(`/avatars/${id}`, avatar);
    const hook = await database_1.Webhook.create({
        id,
        type: schemas_1.WebhookType.Incoming,
        name,
        avatar,
        guild_id: channel.guild_id,
        channel_id: channel.id,
        user_id: req.user_id,
        application: (await database_1.Application.findOneBy({ id: req.user_id })) ?? undefined,
        token: node_crypto_1.default.randomBytes(24).toString("base64url"),
    }).save();
    hook.user = await database_1.User.findOneOrFail({ where: { id: req.user_id } });
    await database_1.AuditLog.log({
        guild_id: channel.guild_id,
        user_id: req.user_id,
        action_type: schemas_1.AuditLogEvents.WEBHOOK_CREATE,
        target_id: hook.id,
        changes: database_1.AuditLog.diff({}, { type: hook.type, name: hook.name, channel_id: hook.channel_id, avatar_hash: hook.avatar }, ["type", "name", "channel_id", "avatar_hash"]),
        reason: req.headers["x-audit-log-reason"],
    });
    await (0, util_1.emitEvent)({
        event: "WEBHOOKS_UPDATE",
        channel_id: channel.id,
        data: { channel_id: channel.id, guild_id: channel.guild_id },
    });
    return res.json((0, Webhook_1.webhookToJSON)(hook));
});
exports.default = router;
//# sourceMappingURL=webhooks.js.map