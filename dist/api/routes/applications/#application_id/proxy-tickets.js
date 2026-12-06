"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const middlewares_1 = require("@spacebar/api/middlewares");
const database_1 = require("@spacebar/database");
const util_1 = require("@spacebar/util");
const activities_1 = require("@spacebar/api/activities");
const router = (0, express_1.Router)({ mergeParams: true });
router.post("/", (0, middlewares_1.route)({}), async (req, res) => {
    const applicationId = req.params.application_id;
    if (!(await database_1.EmbeddedActivity.exists({ where: { application_id: applicationId } })))
        throw util_1.DiscordApiErrors.UNKNOWN_APPLICATION;
    const { channel_id } = (req.body ?? {});
    if (typeof channel_id === "string") {
        const channel = await database_1.Channel.findOne({
            where: { id: channel_id },
            relations: { recipients: true },
        });
        if (!channel)
            throw util_1.DiscordApiErrors.UNKNOWN_CHANNEL;
        (await (0, util_1.getPermission)(req.user_id, channel.guild_id ?? undefined, channel)).hasThrow("VIEW_CHANNEL");
    }
    res.json({
        ticket: (0, activities_1.signProxyTicket)(req.user_id, applicationId, typeof channel_id === "string" ? channel_id : undefined),
    });
});
exports.default = router;
//# sourceMappingURL=proxy-tickets.js.map