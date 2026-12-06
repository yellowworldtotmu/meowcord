"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const util_1 = require("@spacebar/api/util");
const database_1 = require("@spacebar/database");
const util_2 = require("@spacebar/util");
const router = (0, express_1.Router)({ mergeParams: true });
router.post("/", (0, util_1.e2eeRateLimit)("e2ee_keys_query", () => (0, util_1.e2eeLimits)().keyQueriesPerMinute, 60), (0, middlewares_1.route)({
    spacebarOnly: true,
    requestBody: "E2eeKeysQuerySchema",
    responses: { 200: { body: "E2eeKeysQueryResponse" }, 400: { body: "APIErrorResponse" } },
}), async (req, res) => {
    const { user_ids, channel_id } = req.body;
    let channelMembers;
    if (channel_id) {
        const recipients = await database_1.Recipient.find({ where: { channel_id }, select: { user_id: true } });
        if (!recipients.some((r) => r.user_id === req.user_id))
            throw util_2.DiscordApiErrors.UNKNOWN_CHANNEL;
        channelMembers = recipients.map((r) => r.user_id);
    }
    const requested = [...new Set([...(user_ids ?? []), ...(channelMembers ?? [])])].filter((id) => /^\d+$/.test(id));
    if (requested.length > 100)
        throw (0, util_2.FieldErrors)({
            user_ids: { code: "BASE_TYPE_BAD_LENGTH", message: "Must be 100 or fewer in length." },
        });
    const allowed = await (0, util_1.sharesE2eeContext)(req.user_id, requested);
    channelMembers?.forEach((id) => allowed.add(id));
    const ids = requested.filter((id) => allowed.has(id));
    const users = await (0, util_1.e2eeUserKeys)(ids, { channel_id });
    res.json({
        users,
        ...(channelMembers && { channel_members: channelMembers }),
    });
});
exports.default = router;
//# sourceMappingURL=query.js.map