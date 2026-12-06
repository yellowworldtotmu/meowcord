"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ringRecipients = exports.assertRecipient = void 0;
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const router = (0, express_1.Router)({ mergeParams: true });
const assertRecipient = async (req) => {
    if (!(await database_1.Recipient.exists({
        where: { channel_id: req.params.channel_id, user_id: req.user_id },
    })))
        throw util_1.DiscordApiErrors.UNKNOWN_CHANNEL;
};
exports.assertRecipient = assertRecipient;
const ringRecipients = (req) => {
    const recipients = req.body?.recipients;
    if (!Array.isArray(recipients))
        return null;
    const limit = util_1.Config.get().limits.channel.maxGroupDmRecipients;
    if (recipients.length > limit)
        throw (0, util_1.FieldErrors)({ recipients: { code: "BASE_TYPE_BAD_LENGTH", message: `Must be ${limit} or fewer in length.` } });
    return [...new Set(recipients.map(String))];
};
exports.ringRecipients = ringRecipients;
router.get("/", (0, middlewares_1.route)({ responses: { 200: {}, 404: {} } }), async (req, res) => {
    await (0, exports.assertRecipient)(req);
    res.json({ ringable: true });
});
router.patch("/", (0, middlewares_1.route)({ responses: { 204: {}, 404: {} } }), async (req, res) => {
    await (0, exports.assertRecipient)(req);
    res.sendStatus(204);
});
exports.default = router;
//# sourceMappingURL=index.js.map