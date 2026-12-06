"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const typeorm_1 = require("typeorm");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const schemas_1 = require("@spacebar/schemas");
const router = (0, express_1.Router)({ mergeParams: true });
router.put("/", (0, middlewares_1.route)({
    responses: {
        204: {},
    },
}), async (req, res) => {
    const ids = (Array.isArray(req.body?.channel_ids) ? req.body.channel_ids : []).map(String).slice(0, 100);
    const recipients = ids.length
        ? await database_1.Recipient.find({
            where: { user_id: req.user_id, channel_id: (0, typeorm_1.In)(ids) },
            relations: { channel: { recipients: true } },
        })
        : [];
    for (const recipient of recipients.filter((r) => r.channel.type === schemas_1.ChannelType.DM)) {
        recipient.closed = true;
        recipient.message_request_timestamp = null;
        await database_1.Recipient.update({ id: recipient.id }, { closed: true, message_request_timestamp: null });
        await (0, util_1.emitEvent)({
            event: "CHANNEL_DELETE",
            data: await util_1.DmChannelDTO.from(recipient.channel, [req.user_id]),
            user_id: req.user_id,
        });
    }
    res.sendStatus(204);
});
exports.default = router;
//# sourceMappingURL=batch-reject.js.map