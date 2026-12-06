"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const router = (0, express_1.Router)({ mergeParams: true });
router.post("/", (0, middlewares_1.route)({
    requestBody: "AckBulkSchema",
    responses: {
        204: {},
        400: {
            body: "APIErrorResponse",
        },
    },
}), async (req, res) => {
    const body = req.body;
    // TODO: what is read_state_type ?
    await Promise.all([
        // for every new state
        ...body.read_states.map(async (x) => {
            // find an existing one
            const ret = (await database_1.ReadState.findOne({
                where: {
                    user_id: req.user_id,
                    channel_id: x.channel_id,
                },
            })) ??
                // if it doesn't exist, create it (not a promise)
                database_1.ReadState.create({
                    user_id: req.user_id,
                    channel_id: x.channel_id,
                });
            ret.last_message_id = x.message_id;
            //It's a little more complicated than this but this'll do
            ret.mention_count = 0;
            await ret.save();
            await (0, util_1.emitEvent)({
                event: "MESSAGE_ACK",
                user_id: req.user_id,
                data: { channel_id: x.channel_id, message_id: x.message_id, version: Date.now() },
            });
        }),
    ]);
    return res.sendStatus(204);
});
exports.default = router;
//# sourceMappingURL=ack-bulk.js.map