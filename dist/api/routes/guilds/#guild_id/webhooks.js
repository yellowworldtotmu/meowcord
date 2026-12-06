"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const Webhook_1 = require("@spacebar/api/util/handlers/Webhook");
const router = (0, express_1.Router)({ mergeParams: true });
router.get("/", (0, middlewares_1.route)({
    description: "Returns a list of guild webhook objects. Requires the MANAGE_WEBHOOKS permission.",
    permission: "MANAGE_WEBHOOKS",
    responses: {
        200: {
            body: "WebhookListResponse",
        },
    },
}), async (req, res) => {
    const { guild_id } = req.params;
    const webhooks = await database_1.Webhook.find({
        where: { guild_id },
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
exports.default = router;
//# sourceMappingURL=webhooks.js.map