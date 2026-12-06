"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const HTTPError_1 = require("lambert-server/HTTPError");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/api/util");
const router = (0, express_1.Router)({ mergeParams: true });
async function findOwn(req) {
    const scheduled = await database_1.ScheduledMessage.findOne({
        where: { id: req.params.scheduled_message_id, user_id: req.user_id },
    });
    if (!scheduled)
        throw new HTTPError_1.HTTPError("Unknown scheduled message", 404);
    return scheduled;
}
router.patch("/", (0, middlewares_1.route)({
    responses: { 200: {}, 400: { body: "APIErrorResponse" }, 404: { body: "APIErrorResponse" } },
}), async (req, res) => {
    const scheduled = await findOwn(req);
    const body = req.body ?? {};
    if (body.scheduled_timestamp != null)
        scheduled.send_at = (0, util_1.validateScheduledSendAt)(body.scheduled_timestamp);
    if (body.content != null || body.flags != null) {
        scheduled.payload = {
            ...scheduled.payload,
            content: body.content ?? scheduled.payload.content,
            flags: body.flags ?? scheduled.payload.flags,
        };
        (0, util_1.validateScheduledContent)(scheduled.payload);
    }
    await scheduled.save();
    const channel = await database_1.Channel.findOne({
        where: { id: scheduled.channel_id },
        select: { id: true, guild_id: true },
    });
    res.json((0, util_1.scheduledMessageJSON)(scheduled, await database_1.User.findOneOrFail({ where: { id: req.user_id } }), channel?.guild_id));
});
router.delete("/", (0, middlewares_1.route)({ responses: { 204: {}, 404: { body: "APIErrorResponse" } } }), async (req, res) => {
    const scheduled = await findOwn(req);
    await database_1.ScheduledMessage.delete({ id: scheduled.id });
    res.sendStatus(204);
});
exports.default = router;
//# sourceMappingURL=index.js.map