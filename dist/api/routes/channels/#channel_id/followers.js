"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const util_1 = require("@spacebar/api/util");
const database_1 = require("@spacebar/database");
const util_2 = require("@spacebar/util");
const schemas_1 = require("@spacebar/schemas");
const router = (0, express_1.Router)({ mergeParams: true });
router.post("/", (0, middlewares_1.route)({
    permission: "VIEW_CHANNEL",
    responses: {
        200: {},
        400: { body: "APIErrorResponse" },
        403: { body: "APIErrorResponse" },
    },
}), async (req, res) => {
    const { channel_id } = req.params;
    const { webhook_channel_id } = req.body;
    if (!webhook_channel_id)
        throw (0, util_2.FieldErrors)({
            webhook_channel_id: { code: "BASE_TYPE_REQUIRED", message: "This field is required" },
        });
    const [source, target] = await Promise.all([database_1.Channel.findOneOrFail({ where: { id: channel_id } }), database_1.Channel.findOne({ where: { id: webhook_channel_id } })]);
    if (source.type !== schemas_1.ChannelType.GUILD_NEWS)
        throw util_2.DiscordApiErrors.CANNOT_EXECUTE_ON_THIS_CHANNEL_TYPE;
    if (!target?.guild_id || ![schemas_1.ChannelType.GUILD_TEXT, schemas_1.ChannelType.GUILD_NEWS].includes(target.type))
        throw util_2.DiscordApiErrors.UNKNOWN_CHANNEL;
    (await (0, util_2.getPermission)(req.user_id, target.guild_id, target)).hasThrow("MANAGE_WEBHOOKS");
    const existing = await database_1.Webhook.findOne({
        where: {
            type: schemas_1.WebhookType.ChannelFollower,
            channel_id: target.id,
            source_channel_id: source.id,
        },
    });
    if (existing)
        return res.json({ channel_id: source.id, webhook_id: existing.id });
    const { maxWebhooks } = util_2.Config.get().limits.channel;
    if (maxWebhooks && (await database_1.Webhook.count({ where: { channel_id: target.id } })) >= maxWebhooks)
        throw util_2.DiscordApiErrors.MAXIMUM_WEBHOOKS.withParams(maxWebhooks);
    const sourceGuild = await database_1.Guild.findOneOrFail({
        where: { id: source.guild_id },
        select: { id: true, name: true, icon: true },
    });
    const webhook = await database_1.Webhook.create({
        type: schemas_1.WebhookType.ChannelFollower,
        name: `${sourceGuild.name} #${source.name}`.slice(0, 80),
        avatar: sourceGuild.icon ?? undefined,
        guild_id: target.guild_id,
        channel_id: target.id,
        user_id: req.user_id,
        source_guild_id: sourceGuild.id,
        source_channel_id: source.id,
    }).save();
    await Promise.all([
        (0, util_2.emitEvent)({
            event: "WEBHOOKS_UPDATE",
            data: { guild_id: target.guild_id, channel_id: target.id },
            guild_id: target.guild_id,
        }),
        (0, util_1.sendMessage)({
            channel_id: target.id,
            type: schemas_1.MessageType.CHANNEL_FOLLOW_ADD,
            content: `${sourceGuild.name} #${source.name}`,
            author_id: req.user_id,
        }),
    ]);
    return res.json({ channel_id: source.id, webhook_id: webhook.id });
});
exports.default = router;
//# sourceMappingURL=followers.js.map