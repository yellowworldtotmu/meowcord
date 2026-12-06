"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const router = (0, express_1.Router)({ mergeParams: true });
router.post("/", (0, middlewares_1.route)({
    requestBody: "PreloadMessagesRequestSchema",
    responses: {
        200: {
            body: "PublicMessageListResponse",
        },
        400: {
            body: "APIErrorResponse",
        },
    },
}), async (req, res) => {
    const body = req.body;
    body.channels ??= body.channel_ids ?? [];
    if (body.channels.length > util_1.Config.get().limits.message.maxPreloadCount)
        return res.status(400).send({
            code: 400,
            message: `Cannot preload more than ${util_1.Config.get().limits.message.maxPreloadCount} channels at once.`,
        });
    const messages = (await Promise.all([...new Set(body.channels)].map(async (channelId) => {
        try {
            const permissions = await (0, util_1.getPermission)(req.user_id, undefined, channelId);
            if (!permissions.has("VIEW_CHANNEL") || !permissions.has("READ_MESSAGE_HISTORY"))
                return null;
        }
        catch {
            return null;
        }
        return database_1.Message.createQueryBuilder("message")
            .setFindOptions({
            where: { channel_id: channelId },
            order: { timestamp: "DESC", id: "DESC" },
            take: 1,
        })
            .andWhere("((message.flags & :ephemeral) != :ephemeral OR message.interaction_metadata ->> 'user_id' = :requester)", {
            ephemeral: 64,
            requester: req.user_id,
        })
            .getOne();
    }))).filter((x) => x !== null);
    const filteredMessages = messages.map((message) => {
        const x = message.toJSON();
        x.reactions = undefined;
        return x;
    });
    return res.status(200).send(filteredMessages);
});
exports.default = router;
//# sourceMappingURL=preload-messages.js.map