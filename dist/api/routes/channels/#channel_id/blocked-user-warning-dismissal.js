"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const schemas_1 = require("@spacebar/schemas");
const router = (0, express_1.Router)({ mergeParams: true });
router.post("/", (0, middlewares_1.route)({
    responses: {
        204: {},
        404: { body: "APIErrorResponse" },
    },
}), async (req, res) => {
    const { channel_id } = req.params;
    const channel = await database_1.Channel.findOne({ where: { id: channel_id }, select: { id: true, type: true } });
    if (channel?.type !== schemas_1.ChannelType.GROUP_DM)
        throw util_1.DiscordApiErrors.UNKNOWN_CHANNEL;
    const { affected } = await database_1.Recipient.update({ channel_id, user_id: req.user_id }, { blocked_user_warning_dismissed: true });
    if (!affected)
        throw util_1.DiscordApiErrors.UNKNOWN_CHANNEL;
    res.sendStatus(204);
});
exports.default = router;
//# sourceMappingURL=blocked-user-warning-dismissal.js.map