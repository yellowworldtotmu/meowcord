"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const HTTPError_1 = require("lambert-server/HTTPError");
const middlewares_1 = require("@spacebar/api/middlewares");
const util_1 = require("@spacebar/api/util");
const database_1 = require("@spacebar/database");
const util_2 = require("@spacebar/util");
const typeorm_1 = require("typeorm");
const schemas_1 = require("@spacebar/schemas");
const router = (0, express_1.Router)({ mergeParams: true });
exports.default = router;
// should users be able to bulk delete messages or only bots? ANSWER: all users
// should this request fail, if you provide messages older than 14 days/invalid ids? ANSWER: NO
// https://discord.com/developers/docs/resources/channel#bulk-delete-messages
router.post("/", (0, middlewares_1.route)({
    requestBody: "BulkDeleteSchema",
    responses: {
        204: {},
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
    if (!channel.guild_id)
        throw new HTTPError_1.HTTPError("Can't bulk delete dm channel messages", 400);
    const rights = await (0, util_2.getRights)(req.user_id);
    rights.hasThrow("SELF_DELETE_MESSAGES");
    const superuser = rights.has("MANAGE_MESSAGES");
    const permission = await (0, util_2.getPermission)(req.user_id, channel?.guild_id, channel_id);
    const { maxBulkDelete } = util_2.Config.get().limits.message;
    const { messages } = req.body;
    if (messages.length > maxBulkDelete)
        throw (0, util_2.FieldErrors)({
            messages: {
                code: "BASE_TYPE_MAX_LENGTH",
                message: `Must be ${maxBulkDelete} or fewer in length.`,
            },
        });
    if (!superuser)
        permission.hasThrow("MANAGE_MESSAGES");
    else if (!permission.has("MANAGE_MESSAGES"))
        await (0, util_1.noteRightsBypass)(req, "MANAGE_MESSAGES");
    const messageIdsInChannel = (await database_1.Message.find({
        where: { id: (0, typeorm_1.In)(messages), channel_id: channel_id },
        select: { id: true },
    })).map((x) => x.id);
    await database_1.Message.delete({ id: (0, typeorm_1.In)(messageIdsInChannel), channel_id: channel_id });
    if (messageIdsInChannel.length)
        await database_1.AuditLog.log({
            guild_id: channel.guild_id,
            user_id: req.user_id,
            action_type: schemas_1.AuditLogEvents.MESSAGE_BULK_DELETE,
            target_id: channel_id,
            options: { count: `${messageIdsInChannel.length}` },
            reason: req.headers["x-audit-log-reason"],
        });
    await (0, util_2.emitEvent)({
        event: "MESSAGE_DELETE_BULK",
        channel_id,
        data: { ids: messageIdsInChannel, channel_id, guild_id: channel.guild_id },
    });
    res.sendStatus(204);
});
//# sourceMappingURL=bulk-delete.js.map