"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.PURGE_BATCH = void 0;
const express_1 = require("express");
const HTTPError_1 = require("lambert-server/HTTPError");
const typeorm_1 = require("typeorm");
const middlewares_1 = require("@spacebar/api/middlewares");
const util_1 = require("@spacebar/api/util");
const database_1 = require("@spacebar/database");
const util_2 = require("@spacebar/util");
const schemas_1 = require("@spacebar/schemas");
const router = (0, express_1.Router)({ mergeParams: true });
exports.PURGE_BATCH = 1000;
/**
TODO: apply the delete bit by bit to prevent client and database stress
**/
router.post("/", (0, middlewares_1.route)({
    /*body: "PurgeSchema",*/
    responses: {
        204: {},
        400: {
            body: "APIErrorResponse",
        },
        404: {},
        403: {},
    },
}), async (req, res) => {
    const { channel_id } = req.params;
    const channel = await database_1.Channel.findOneOrFail({
        where: { id: channel_id },
    });
    if (!channel.guild_id)
        throw new HTTPError_1.HTTPError("Can't purge dm channels", 400);
    (0, schemas_1.isTextChannel)(channel.type);
    const rights = await (0, util_2.getRights)(req.user_id);
    if (!rights.has("MANAGE_MESSAGES")) {
        const permissions = await (0, util_2.getPermission)(req.user_id, channel.guild_id, channel_id);
        permissions.hasThrow("MANAGE_MESSAGES");
        permissions.hasThrow("MANAGE_CHANNELS");
    }
    else if (!(await (0, util_1.permitted)(async () => (await (0, util_2.getPermission)(req.user_id, channel.guild_id, channel_id)).has(["MANAGE_MESSAGES", "MANAGE_CHANNELS"]))))
        await (0, util_1.noteRightsBypass)(req, "MANAGE_MESSAGES");
    const { before, after } = req.body;
    // TODO: send the deletion event bite-by-bite to prevent client stress
    const query = {
        order: { id: "ASC" },
        take: exports.PURGE_BATCH,
        select: { id: true },
        where: {
            channel_id,
            id: (0, typeorm_1.Between)(after, before), // the right way around
            author_id: rights.has("SELF_DELETE_MESSAGES") ? undefined : (0, typeorm_1.Not)(req.user_id),
            // if you lack the right of self-deletion, you can't delete your own messages, even in purges
        },
    };
    const messages = await database_1.Message.find(query);
    if (messages.length == 0) {
        res.sendStatus(304);
        return;
    }
    await database_1.Message.delete(messages.map((x) => x.id));
    await (0, util_2.emitEvent)({
        event: "MESSAGE_DELETE_BULK",
        channel_id,
        data: {
            ids: messages.map((x) => x.id),
            channel_id,
            guild_id: channel.guild_id,
        },
    });
    res.sendStatus(204);
});
exports.default = router;
//# sourceMappingURL=purge.js.map