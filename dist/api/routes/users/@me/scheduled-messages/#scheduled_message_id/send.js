"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const HTTPError_1 = require("lambert-server/HTTPError");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/api/util");
const router = (0, express_1.Router)({ mergeParams: true });
router.post("/", (0, middlewares_1.route)({
    responses: { 204: {}, 400: { body: "APIErrorResponse" }, 404: { body: "APIErrorResponse" } },
}), async (req, res) => {
    const scheduled = await database_1.ScheduledMessage.findOne({
        where: { id: req.params.scheduled_message_id, user_id: req.user_id },
    });
    if (!scheduled)
        throw new HTTPError_1.HTTPError("Unknown scheduled message", 404);
    if (scheduled.state !== database_1.ScheduledMessageState.SCHEDULED) {
        await database_1.ScheduledMessage.update({ id: scheduled.id }, { state: database_1.ScheduledMessageState.SCHEDULED });
        scheduled.state = database_1.ScheduledMessageState.SCHEDULED;
    }
    if (!(await (0, util_1.dispatchScheduledMessage)(scheduled)))
        throw new HTTPError_1.HTTPError("Failed to send the scheduled message", 400);
    res.sendStatus(204);
});
exports.default = router;
//# sourceMappingURL=send.js.map